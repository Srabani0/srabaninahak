import { and, count, eq, gt, lt, min } from "drizzle-orm";

import { db } from "@/db/client";
import { loginAttempts } from "@/db/schema";

export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_MAX_FAILURES = 5;
const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

export interface LoginBlock {
  blocked: boolean;
  /** Seconds until the oldest failure in the window expires (0 when not blocked). */
  retryAfterSec: number;
}

/** Blocks an IP after LOGIN_MAX_FAILURES failed attempts within LOGIN_WINDOW_MS. */
export async function getLoginBlock(ip: string, now = Date.now()): Promise<LoginBlock> {
  const since = new Date(now - LOGIN_WINDOW_MS);
  const [row] = await db
    .select({ failures: count(), oldest: min(loginAttempts.createdAt) })
    .from(loginAttempts)
    .where(and(eq(loginAttempts.ip, ip), eq(loginAttempts.success, false), gt(loginAttempts.createdAt, since)));

  const failures = row?.failures ?? 0;
  if (failures < LOGIN_MAX_FAILURES || !row?.oldest) return { blocked: false, retryAfterSec: 0 };
  const oldest = new Date(row.oldest).getTime();
  return { blocked: true, retryAfterSec: Math.max(1, Math.ceil((oldest + LOGIN_WINDOW_MS - now) / 1000)) };
}

export async function recordLoginAttempt(ip: string, email: string | null, success: boolean): Promise<void> {
  await db.insert(loginAttempts).values({ ip, email: email?.slice(0, 320) ?? null, success });
}

/** Housekeeping: drop attempts older than 30 days. Called after successful logins. */
export async function pruneLoginAttempts(now = Date.now()): Promise<void> {
  await db.delete(loginAttempts).where(lt(loginAttempts.createdAt, new Date(now - RETENTION_MS)));
}
