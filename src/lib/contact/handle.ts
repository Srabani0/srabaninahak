import { contactSchema, type ContactData, type ContactField, type ContactResult } from "@/lib/validations/contact";

/** Fastest plausible human submit time after the form appears. */
export const MIN_FILL_MS = 3000;

const FIELDS: readonly ContactField[] = ["name", "email", "subject", "message", "phone"];

/** Side effects of a contact submission, injected so the flow can be unit-tested without a DB or network. */
export interface ContactDeps {
  now: () => number;
  ip: () => Promise<string>;
  verifyTurnstile: (token: string | undefined, ip: string) => Promise<boolean>;
  hashIp: (ip: string) => string;
  /** Minutes to wait when over a limit, else null. */
  rateLimit: (ipHash: string) => Promise<number | null>;
  save: (data: ContactData, ipHash: string) => Promise<void>;
  /** Runs after the response is sent (emails, WhatsApp alert). Must not throw into the caller. */
  notify: (data: ContactData) => void;
}

/**
 * Contact form flow. Order matters: cheap checks first, the database last.
 * 1. Validate (Zod) → field errors.
 * 2. Honeypot / impossibly fast submit → pretend success, store nothing (bots learn nothing).
 * 3. Turnstile (when configured) → 4. per-IP + global rate limits (hashed IP).
 * 5. Save to the inbox, then notify after responding.
 */
export async function handleContact(input: unknown, deps: ContactDeps): Promise<ContactResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<ContactField, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && (FIELDS as readonly string[]).includes(key) && !fieldErrors[key as ContactField]) {
        fieldErrors[key as ContactField] = issue.message;
      }
    }
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors };
  }
  const data = parsed.data;
  const firstName = data.name.split(" ")[0] || data.name;

  const elapsed = deps.now() - data.startedAt;
  if (data.website || elapsed < MIN_FILL_MS) {
    return { ok: true, firstName, whatsapp: data.preferWhatsapp };
  }

  const ip = await deps.ip();
  if (!(await deps.verifyTurnstile(data.turnstileToken, ip))) {
    return { ok: false, error: "Couldn't verify you're human — please complete the check and try again." };
  }

  const ipHash = deps.hashIp(ip);
  const wait = await deps.rateLimit(ipHash);
  if (wait !== null) {
    return {
      ok: false,
      error: `You've sent a few messages already — please try again in ${wait >= 60 ? `${Math.round(wait / 60)} hours` : `${wait} minutes`}, or reach me on WhatsApp.`,
      retryAfterMinutes: wait,
    };
  }

  try {
    await deps.save(data, ipHash);
  } catch (error) {
    console.error("[contact] could not save message", error);
    return { ok: false, error: "Something went wrong on my side and your message wasn't sent. Please try again, or email me directly." };
  }

  deps.notify(data);
  return { ok: true, firstName, whatsapp: data.preferWhatsapp };
}
