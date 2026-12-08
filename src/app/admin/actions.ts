"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getClientIp } from "@/lib/auth/ip";
import { attemptLogin, GENERIC_LOGIN_ERROR } from "@/lib/auth/login";
import { clearSessionCookie, setSessionCookie } from "@/lib/auth/server";
import { safeAdminRedirect, type LoginInput } from "@/lib/validations/auth";

export interface LoginActionResult {
  error: string;
  retryAfterSec?: number;
}

/**
 * Server Actions are POST-only and Next.js verifies the Origin header against the host,
 * which (with the SameSite=Lax cookie) protects them from CSRF.
 */
export async function loginAction(input: LoginInput): Promise<LoginActionResult | undefined> {
  const ip = getClientIp(await headers());
  const result = await attemptLogin(input, ip);

  if (!result.ok) {
    if (result.reason === "rate_limited") {
      const minutes = Math.ceil((result.retryAfterSec ?? 60) / 60);
      return {
        error: `Too many attempts. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
        retryAfterSec: result.retryAfterSec,
      };
    }
    return { error: GENERIC_LOGIN_ERROR };
  }

  await setSessionCookie(result.token, result.remember);
  redirect(safeAdminRedirect(input.next));
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/admin");
}
