import { eq } from "drizzle-orm";

import { db } from "@/db/client";
import { admins } from "@/db/schema";
import { loginSchema } from "@/lib/validations/auth";
import { passwordVersion, verifyPassword } from "./password";
import { getLoginBlock, pruneLoginAttempts, recordLoginAttempt } from "./rate-limit";
import { signSession } from "./session";

export const GENERIC_LOGIN_ERROR = "Invalid email or password";

export type LoginResult =
  | { ok: true; token: string; remember: boolean }
  | { ok: false; reason: "invalid" | "rate_limited"; retryAfterSec?: number };

/**
 * Core login flow (framework-agnostic so it can be unit-tested):
 * validate → rate-limit check → constant-ish-time password check → record attempt → sign JWT.
 */
export async function attemptLogin(input: unknown, ip: string): Promise<LoginResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const { email, password, remember } = parsed.data;

  // Independent reads in parallel: fewer serial round trips to Neon.
  const [block, [admin]] = await Promise.all([
    getLoginBlock(ip),
    db
      .select({ id: admins.id, email: admins.email, passwordHash: admins.passwordHash })
      .from(admins)
      .where(eq(admins.email, email))
      .limit(1),
  ]);
  if (block.blocked) return { ok: false, reason: "rate_limited", retryAfterSec: block.retryAfterSec };

  const valid = await verifyPassword(password, admin?.passwordHash);

  if (!valid || !admin) {
    await recordLoginAttempt(ip, email, false);
    return { ok: false, reason: "invalid" };
  }

  await Promise.all([
    recordLoginAttempt(ip, email, true),
    db.update(admins).set({ lastLoginAt: new Date() }).where(eq(admins.id, admin.id)),
  ]);
  // Best-effort housekeeping; never blocks or fails the login.
  void pruneLoginAttempts().catch(() => undefined);

  const token = await signSession({
    adminId: admin.id,
    email: admin.email,
    pv: passwordVersion(admin.passwordHash),
    remember,
  });
  return { ok: true, token, remember };
}
