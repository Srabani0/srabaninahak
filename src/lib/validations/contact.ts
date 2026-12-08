import { z } from "zod";

/** Strips control characters (keeps newlines/tabs) so nothing odd reaches the inbox or email headers. */
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
const oneLine = (s: string) => clean(s).replace(/\s+/g, " ");

export const contactSchema = z
  .object({
    name: z.string().transform(oneLine).pipe(z.string().min(2, "Please tell me your name").max(120, "That name is a bit long")),
    email: z.string().transform(oneLine).pipe(z.email("Enter a valid email so I can reply").max(320)),
    subject: z.string().transform(oneLine).pipe(z.string().max(200, "Keep the subject under 200 characters")),
    message: z
      .string()
      .transform(clean)
      .pipe(z.string().min(10, "A little more detail, please (10+ characters)").max(5000, "Please keep it under 5,000 characters")),
    preferWhatsapp: z.boolean(),
    phone: z.string().transform(oneLine),
    /** Honeypot — real people never see or fill it. Filled → the server pretends success and drops it. */
    website: z.string().max(500).optional(),
    /** Cloudflare Turnstile token (only when Turnstile is configured). */
    turnstileToken: z.string().max(4096).optional(),
    /** ms timestamp when the form was rendered — submissions faster than a human can type are dropped. */
    startedAt: z.number().int().nonnegative(),
  })
  .superRefine((v, ctx) => {
    const digits = v.phone.replace(/\D/g, "");
    if (v.preferWhatsapp && !digits) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: "Add your WhatsApp number (with country code)" });
    } else if (digits && (digits.length < 8 || digits.length > 15)) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: "Use 8–15 digits including the country code" });
    }
  });

export type ContactInput = z.input<typeof contactSchema>;
export type ContactData = z.output<typeof contactSchema>;

export type ContactField = "name" | "email" | "subject" | "message" | "phone";

export type ContactResult =
  | { ok: true; firstName: string; whatsapp: boolean }
  | { ok: false; error: string; fieldErrors?: Partial<Record<ContactField, string>>; retryAfterMinutes?: number };
