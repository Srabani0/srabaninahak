import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { before, describe, it } from "node:test";

import { SignJWT } from "jose";

import { getClientIp } from "@/lib/auth/ip";
import { passwordVersion, verifyPassword } from "@/lib/auth/password";
import { signSession, verifySession } from "@/lib/auth/session";
import { changePasswordSchema, loginSchema, newPasswordRules, safeAdminRedirect } from "@/lib/validations/auth";

const SECRET = "unit-test-secret-that-is-at-least-32-characters-long";

before(() => {
  process.env.AUTH_SECRET = SECRET;
});

describe("loginSchema", () => {
  it("normalises the email", () => {
    const r = loginSchema.safeParse({ email: "  Admin@Example.COM ", password: "x", remember: false });
    assert.ok(r.success);
    assert.equal(r.data.email, "admin@example.com");
  });

  it("rejects missing fields and invalid emails", () => {
    assert.ok(!loginSchema.safeParse({ email: "", password: "x", remember: false }).success);
    assert.ok(!loginSchema.safeParse({ email: "not-an-email", password: "x", remember: false }).success);
    assert.ok(!loginSchema.safeParse({ email: "a@b.co", password: "", remember: false }).success);
  });
});

describe("password rules", () => {
  it("requires 12+ characters with a letter and a number", () => {
    assert.ok(!newPasswordRules.safeParse("short1").success);
    assert.ok(!newPasswordRules.safeParse("onlyletterslong").success);
    assert.ok(!newPasswordRules.safeParse("123456789012").success);
    assert.ok(newPasswordRules.safeParse("sketch-to-code-2026").success);
  });

  it("change password: must match and must differ from the current one", () => {
    const mismatch = changePasswordSchema.safeParse({ currentPassword: "old", newPassword: "sketch-to-code-2026", confirmPassword: "other" });
    assert.ok(!mismatch.success && mismatch.error.issues.some((i) => i.path[0] === "confirmPassword"));

    const same = changePasswordSchema.safeParse({
      currentPassword: "sketch-to-code-2026",
      newPassword: "sketch-to-code-2026",
      confirmPassword: "sketch-to-code-2026",
    });
    assert.ok(!same.success && same.error.issues.some((i) => i.path[0] === "newPassword"));
  });
});

describe("safeAdminRedirect", () => {
  it("allows admin paths", () => {
    assert.equal(safeAdminRedirect("/admin/projects"), "/admin/projects");
  });

  it("blocks open redirects and non-admin targets", () => {
    for (const bad of [undefined, null, "", "https://evil.example", "//evil.example", "/\\evil.example", "/admin\\..\\x", "/blog", "/admin"]) {
      assert.equal(safeAdminRedirect(bad), "/admin/dashboard", String(bad));
    }
  });
});

describe("session JWT", () => {
  const input = { adminId: randomUUID(), email: "admin@example.com", pv: "abc123", remember: true };

  it("round-trips a signed session", async () => {
    const token = await signSession(input);
    const payload = await verifySession(token);
    assert.equal(payload?.sub, input.adminId);
    assert.equal(payload?.email, input.email);
    assert.equal(payload?.pv, input.pv);
    assert.equal(payload?.rem, true);
  });

  it("rejects missing, garbage and tampered tokens", async () => {
    assert.equal(await verifySession(undefined), null);
    assert.equal(await verifySession("not.a.jwt"), null);
    const token = await signSession(input);
    const [h, p, s] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(p!, "base64url").toString()), email: "evil@example.com" })).toString("base64url");
    assert.equal(await verifySession(`${h}.${forged}.${s}`), null);
  });

  it("rejects tokens signed with another secret", async () => {
    const token = await new SignJWT({ email: input.email, pv: "x", rem: false })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(input.adminId)
      .setIssuer("srabani-portfolio")
      .setAudience("admin")
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode("a-completely-different-secret-of-32+-chars"));
    assert.equal(await verifySession(token), null);
  });

  it("rejects expired tokens and tokens with a non-UUID subject", async () => {
    const key = new TextEncoder().encode(SECRET);
    const base = () =>
      new SignJWT({ email: input.email, pv: "x", rem: false }).setProtectedHeader({ alg: "HS256" }).setIssuer("srabani-portfolio").setAudience("admin");
    const expired = await base().setSubject(input.adminId).setExpirationTime(Math.floor(Date.now() / 1000) - 60).sign(key);
    assert.equal(await verifySession(expired), null);
    const badSub = await base().setSubject("1 OR 1=1").setExpirationTime("1h").sign(key);
    assert.equal(await verifySession(badSub), null);
  });

  it("refuses to sign with a short secret", async () => {
    const saved = process.env.AUTH_SECRET;
    process.env.AUTH_SECRET = "too-short";
    try {
      await assert.rejects(signSession(input));
    } finally {
      process.env.AUTH_SECRET = saved;
    }
  });
});

describe("passwords", () => {
  it("never accepts a login for an unknown account (dummy hash)", async () => {
    assert.equal(await verifyPassword("anything", null), false);
  });

  it("password version changes with the hash and is short", () => {
    const a = passwordVersion("$2b$12$aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa");
    const b = passwordVersion("$2b$12$bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb");
    assert.notEqual(a, b);
    assert.equal(a.length, 16);
  });
});

describe("getClientIp", () => {
  it("takes the first forwarded address, then x-real-ip, else unknown", () => {
    assert.equal(getClientIp(new Headers({ "x-forwarded-for": "203.0.113.1, 10.0.0.1" })), "203.0.113.1");
    assert.equal(getClientIp(new Headers({ "x-real-ip": "198.51.100.2" })), "198.51.100.2");
    assert.equal(getClientIp(new Headers()), "unknown");
  });

  it("caps very long header values", () => {
    assert.equal(getClientIp(new Headers({ "x-forwarded-for": "a".repeat(500) })).length, 64);
  });
});
