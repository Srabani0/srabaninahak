import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { handleContact, MIN_FILL_MS, type ContactDeps } from "@/lib/contact/handle";
import { contactSchema, type ContactData, type ContactInput } from "@/lib/validations/contact";

const NOW = 1_800_000_000_000;

const valid = (over: Partial<ContactInput> = {}): ContactInput => ({
  name: "Ada Lovelace",
  email: "ada@example.com",
  subject: "Hello",
  message: "I would love to talk about a project.",
  preferWhatsapp: false,
  phone: "",
  website: "",
  startedAt: NOW - 60_000,
  ...over,
});

/** Fake dependencies that record every call. */
function fakeDeps(over: Partial<ContactDeps> = {}) {
  const calls = { saved: [] as { data: ContactData; ipHash: string }[], notified: [] as ContactData[], turnstile: 0, rateLimit: 0 };
  const deps: ContactDeps = {
    now: () => NOW,
    ip: async () => "203.0.113.7",
    verifyTurnstile: async () => {
      calls.turnstile++;
      return true;
    },
    hashIp: (ip) => `hash:${ip}`,
    rateLimit: async () => {
      calls.rateLimit++;
      return null;
    },
    save: async (data, ipHash) => {
      calls.saved.push({ data, ipHash });
    },
    notify: (data) => {
      calls.notified.push(data);
    },
    ...over,
  };
  return { deps, calls };
}

describe("contactSchema", () => {
  it("accepts a normal message and trims/collapses whitespace", () => {
    const r = contactSchema.safeParse(valid({ name: "  Ada   Lovelace ", subject: " Hi\n there " }));
    assert.ok(r.success);
    assert.equal(r.data.name, "Ada Lovelace");
    assert.equal(r.data.subject, "Hi there");
  });

  it("strips control characters but keeps newlines in the message", () => {
    const r = contactSchema.safeParse(valid({ message: "Line one\u0007\nLine two is here" }));
    assert.ok(r.success);
    assert.equal(r.data.message, "Line one\nLine two is here");
  });

  it("removes header-injection newlines from single-line fields", () => {
    const r = contactSchema.safeParse(valid({ subject: "Hi\r\nBcc: victim@example.com" }));
    assert.ok(r.success);
    assert.ok(!/[\r\n]/.test(r.data.subject));
  });

  it("rejects short names, bad emails and short messages", () => {
    const r = contactSchema.safeParse(valid({ name: "A", email: "nope", message: "short" }));
    assert.ok(!r.success);
    const paths = r.error.issues.map((i) => i.path[0]);
    assert.deepEqual(new Set(paths), new Set(["name", "email", "message"]));
  });

  it("rejects messages over 5000 characters", () => {
    assert.ok(!contactSchema.safeParse(valid({ message: "x".repeat(5001) })).success);
  });

  it("requires a phone number when WhatsApp is preferred", () => {
    const r = contactSchema.safeParse(valid({ preferWhatsapp: true, phone: "" }));
    assert.ok(!r.success);
    assert.equal(r.error.issues[0]?.path[0], "phone");
  });

  it("validates phone length (8–15 digits) and accepts formatted numbers", () => {
    assert.ok(!contactSchema.safeParse(valid({ preferWhatsapp: true, phone: "12345" })).success);
    assert.ok(!contactSchema.safeParse(valid({ phone: "1".repeat(16) })).success);
    assert.ok(contactSchema.safeParse(valid({ preferWhatsapp: true, phone: "+91 98765 43210" })).success);
  });
});

describe("handleContact", () => {
  it("saves a valid message with the hashed IP and notifies", async () => {
    const { deps, calls } = fakeDeps();
    const result = await handleContact(valid(), deps);
    assert.deepEqual(result, { ok: true, firstName: "Ada", whatsapp: false });
    assert.equal(calls.saved.length, 1);
    assert.equal(calls.saved[0]?.ipHash, "hash:203.0.113.7");
    assert.equal(calls.notified.length, 1);
  });

  it("returns field errors for invalid input without touching anything else", async () => {
    const { deps, calls } = fakeDeps();
    const result = await handleContact(valid({ email: "bad", message: "hey" }), deps);
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.ok(result.fieldErrors?.email);
    assert.ok(result.fieldErrors?.message);
    assert.equal(calls.saved.length + calls.turnstile + calls.rateLimit, 0);
  });

  it("rejects non-object input", async () => {
    const { deps } = fakeDeps();
    const result = await handleContact("<script>", deps);
    assert.equal(result.ok, false);
  });

  it("fakes success for a filled honeypot and stores nothing", async () => {
    const { deps, calls } = fakeDeps();
    const result = await handleContact(valid({ website: "http://spam.example" }), deps);
    assert.equal(result.ok, true);
    assert.equal(calls.saved.length, 0);
    assert.equal(calls.notified.length, 0);
  });

  it("fakes success for impossibly fast submissions", async () => {
    const { deps, calls } = fakeDeps();
    const result = await handleContact(valid({ startedAt: NOW - (MIN_FILL_MS - 1) }), deps);
    assert.equal(result.ok, true);
    assert.equal(calls.saved.length, 0);
  });

  it("blocks when Turnstile fails", async () => {
    const { deps, calls } = fakeDeps({ verifyTurnstile: async () => false });
    const result = await handleContact(valid(), deps);
    assert.equal(result.ok, false);
    assert.equal(calls.saved.length, 0);
  });

  it("reports the wait when rate limited (minutes and hours)", async () => {
    const short = await handleContact(valid(), fakeDeps({ rateLimit: async () => 10 }).deps);
    assert.ok(!short.ok && short.retryAfterMinutes === 10 && short.error.includes("10 minutes"));

    const long = await handleContact(valid(), fakeDeps({ rateLimit: async () => 720 }).deps);
    assert.ok(!long.ok && long.error.includes("12 hours"));
  });

  it("returns a friendly error when saving fails and does not notify", async () => {
    const original = console.error;
    console.error = () => undefined;
    try {
      const { deps, calls } = fakeDeps({
        save: async () => {
          throw new Error("db down");
        },
      });
      const result = await handleContact(valid(), deps);
      assert.equal(result.ok, false);
      assert.equal(calls.notified.length, 0);
    } finally {
      console.error = original;
    }
  });

  it("flags WhatsApp preference in the result", async () => {
    const { deps, calls } = fakeDeps();
    const result = await handleContact(valid({ preferWhatsapp: true, phone: "+44 7700 900123" }), deps);
    assert.deepEqual(result, { ok: true, firstName: "Ada", whatsapp: true });
    assert.equal(calls.saved[0]?.data.phone, "+44 7700 900123");
  });
});
