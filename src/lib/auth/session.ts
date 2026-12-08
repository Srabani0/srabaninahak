/**
 * JWT session primitives. Edge-safe (used by middleware): no DB, no Node APIs, no "server-only".
 */
import { jwtVerify, SignJWT, type JWTPayload } from "jose";

export const SESSION_COOKIE = "sp_admin_session";
/** 7 days, in seconds. */
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

const ISSUER = "srabani-portfolio";
const AUDIENCE = "admin";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface SessionPayload extends JWTPayload {
  sub: string;
  email: string;
  /** Password version — changes when the password changes, invalidating older sessions. */
  pv: string;
  /** "Remember me" — whether the cookie is persistent. */
  rem: boolean;
}

function secretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set and at least 32 characters long.");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(input: {
  adminId: string;
  email: string;
  pv: string;
  remember: boolean;
}): Promise<string> {
  return new SignJWT({ email: input.email, pv: input.pv, rem: input.remember })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(input.adminId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey());
}

/** Returns the payload if the token is authentic, unexpired and well-formed; otherwise null. */
export async function verifySession(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
    });
    if (
      typeof payload.sub !== "string" ||
      !UUID.test(payload.sub) ||
      typeof payload.email !== "string" ||
      typeof payload.pv !== "string" ||
      typeof payload.rem !== "boolean"
    ) {
      return null;
    }
    return payload as SessionPayload;
  } catch {
    return null;
  }
}
