"use server";

import { and, eq, ne } from "drizzle-orm";

import { db } from "@/db/client";
import { admins } from "@/db/schema";
import { hashPassword, passwordVersion, verifyPassword } from "@/lib/auth/password";
import { requireAdmin, setSessionCookie } from "@/lib/auth/server";
import { signSession } from "@/lib/auth/session";
import { changeEmailSchema, changePasswordSchema } from "@/lib/validations/auth";

export type AccountActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string; field?: "currentPassword" | "newPassword" | "confirmPassword" | "newEmail" };

async function loadAdmin(id: string) {
  const [row] = await db.select().from(admins).where(eq(admins.id, id)).limit(1);
  return row ?? null;
}

export async function changePasswordAction(input: unknown): Promise<AccountActionResult> {
  const session = await requireAdmin();
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const admin = await loadAdmin(session.id);
  if (!admin) return { ok: false, error: "Account not found" };
  if (!(await verifyPassword(parsed.data.currentPassword, admin.passwordHash))) {
    return { ok: false, error: "Current password is incorrect", field: "currentPassword" };
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await db.update(admins).set({ passwordHash }).where(eq(admins.id, admin.id));

  // The password version changed, so every other session is now invalid; re-issue ours.
  const token = await signSession({ adminId: admin.id, email: admin.email, pv: passwordVersion(passwordHash), remember: session.remember });
  await setSessionCookie(token, session.remember);
  return { ok: true, message: "Password updated. Other sessions have been signed out." };
}

export async function changeEmailAction(input: unknown): Promise<AccountActionResult> {
  const session = await requireAdmin();
  const parsed = changeEmailSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const admin = await loadAdmin(session.id);
  if (!admin) return { ok: false, error: "Account not found" };
  if (!(await verifyPassword(parsed.data.currentPassword, admin.passwordHash))) {
    return { ok: false, error: "Current password is incorrect", field: "currentPassword" };
  }
  if (parsed.data.newEmail === admin.email) {
    return { ok: false, error: "That's already your email", field: "newEmail" };
  }
  const [clash] = await db
    .select({ id: admins.id })
    .from(admins)
    .where(and(eq(admins.email, parsed.data.newEmail), ne(admins.id, admin.id)))
    .limit(1);
  if (clash) return { ok: false, error: "That email can't be used", field: "newEmail" };

  await db.update(admins).set({ email: parsed.data.newEmail }).where(eq(admins.id, admin.id));
  const token = await signSession({ adminId: admin.id, email: parsed.data.newEmail, pv: passwordVersion(admin.passwordHash), remember: session.remember });
  await setSessionCookie(token, session.remember);
  return { ok: true, message: `Email changed to ${parsed.data.newEmail}` };
}
