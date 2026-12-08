import "server-only";

import { and, count, eq, gte } from "drizzle-orm";
import { createHmac } from "node:crypto";

import { db } from "@/db/client";
import { messages } from "@/db/schema";

/** Per-IP limits: a short burst window and a daily cap. Plus a site-wide flood guard. */
export const CONTACT_LIMITS = {
  burst: { max: 3, minutes: 10 },
  daily: { max: 10, minutes: 24 * 60 },
  global: { max: 60, minutes: 60 },
} as const;

/** Keyed hash so stored values can't be reversed into IPs (rainbow tables need the secret). */
export function hashIp(ip: string): string {
  const secret = process.env.AUTH_SECRET ?? "dev-only-secret";
  return createHmac("sha256", secret).update(`contact:${ip}`).digest("hex");
}

const since = (minutes: number) => new Date(Date.now() - minutes * 60_000);

/** Returns minutes to wait when the sender (or the whole site) is over a limit, else null. */
export async function contactRateLimit(ipHash: string): Promise<number | null> {
  const [[burst], [daily], [global]] = await Promise.all([
    db.select({ n: count() }).from(messages).where(and(eq(messages.ipHash, ipHash), gte(messages.createdAt, since(CONTACT_LIMITS.burst.minutes)))),
    db.select({ n: count() }).from(messages).where(and(eq(messages.ipHash, ipHash), gte(messages.createdAt, since(CONTACT_LIMITS.daily.minutes)))),
    db.select({ n: count() }).from(messages).where(gte(messages.createdAt, since(CONTACT_LIMITS.global.minutes))),
  ]);
  if ((daily?.n ?? 0) >= CONTACT_LIMITS.daily.max) return 60 * 12;
  if ((burst?.n ?? 0) >= CONTACT_LIMITS.burst.max) return CONTACT_LIMITS.burst.minutes;
  if ((global?.n ?? 0) >= CONTACT_LIMITS.global.max) return 30;
  return null;
}

export function turnstileEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}

/** Verifies a Cloudflare Turnstile token. Passes automatically when Turnstile isn't configured. */
export async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  if (!turnstileEnabled()) return true;
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token });
    if (ip !== "unknown") body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, signal: AbortSignal.timeout(8000) });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch (error) {
    console.error("[turnstile] verification failed", error);
    return false;
  }
}
