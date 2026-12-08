import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";

export const BCRYPT_COST = 12;

/**
 * A bcrypt hash of a random, discarded string. Compared against when the email is unknown
 * so a failed login takes the same time whether or not the account exists.
 */
const DUMMY_HASH = "$2b$12$X97hZ4gSH7pH0qGz5hOtnO2biZTHbJI5qqNtowYv45fCIJGhrm.mS";

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_COST);
}

export async function verifyPassword(plain: string, hash: string | null | undefined): Promise<boolean> {
  const ok = await bcrypt.compare(plain, hash ?? DUMMY_HASH);
  return ok && Boolean(hash);
}

/** Short fingerprint of the password hash, embedded in the JWT as `pv`. */
export function passwordVersion(passwordHash: string): string {
  return createHash("sha256").update(passwordHash).digest("base64url").slice(0, 16);
}
