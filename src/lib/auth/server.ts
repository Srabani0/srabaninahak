import "server-only";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { db } from "@/db/client";
import { admins } from "@/db/schema";
import { passwordVersion } from "./password";
import { SESSION_COOKIE, SESSION_MAX_AGE, verifySession } from "./session";

export interface CurrentAdmin {
  id: string;
  email: string;
  lastLoginAt: Date | null;
  remember: boolean;
}

export async function setSessionCookie(token: string, remember: boolean): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Without "Remember me" this is a browser-session cookie (no maxAge); the JWT still expires in 7 days.
    ...(remember ? { maxAge: SESSION_MAX_AGE } : {}),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/**
 * Full server-side session check: verifies the JWT *and* that the admin still exists and the
 * password hasn't changed since the token was issued. Memoised per request.
 */
export const getCurrentAdmin = cache(async (): Promise<CurrentAdmin | null> => {
  const store = await cookies();
  const payload = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!payload) return null;

  const [admin] = await db
    .select({ id: admins.id, email: admins.email, passwordHash: admins.passwordHash, lastLoginAt: admins.lastLoginAt })
    .from(admins)
    .where(eq(admins.id, payload.sub))
    .limit(1);
  if (!admin || passwordVersion(admin.passwordHash) !== payload.pv) return null;

  return { id: admin.id, email: admin.email, lastLoginAt: admin.lastLoginAt, remember: payload.rem };
});

/** Use at the top of every admin page, layout, Server Action and route handler. */
export async function requireAdmin(): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin");
  return admin;
}
