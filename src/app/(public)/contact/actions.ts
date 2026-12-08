"use server";

import { headers } from "next/headers";
import { after } from "next/server";

import { db } from "@/db/client";
import { getSiteSettings } from "@/db/queries/settings";
import { messages } from "@/db/schema";
import { getClientIp } from "@/lib/auth/ip";
import { handleContact } from "@/lib/contact/handle";
import { contactRateLimit, hashIp, verifyTurnstile } from "@/lib/contact/spam";
import { sendContactEmails } from "@/lib/email/contact";
import { notifyOwnerOnWhatsApp } from "@/lib/whatsapp/notify";
import type { ContactResult } from "@/lib/validations/contact";

/**
 * Contact form Server Action. The flow lives in handleContact (unit-tested); this wires in the
 * real database, headers and notifications. Emails / WhatsApp run *after* the response so the
 * visitor never waits on (or sees failures from) third-party APIs. Next.js checks Origin vs Host
 * on Server Actions, which covers CSRF.
 */
export async function submitContactAction(input: unknown): Promise<ContactResult> {
  return handleContact(input, {
    now: Date.now,
    ip: async () => getClientIp(await headers()),
    verifyTurnstile,
    hashIp,
    rateLimit: contactRateLimit,
    save: async (data, ipHash) => {
      await db.insert(messages).values({
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        subject: data.subject || null,
        message: data.message,
        source: data.preferWhatsapp ? "whatsapp" : "form",
        ipHash,
      });
    },
    notify: (data) =>
      after(async () => {
        const settings = await getSiteSettings().catch(() => null);
        await Promise.allSettled([sendContactEmails(data, settings), notifyOwnerOnWhatsApp(data)]);
      }),
  });
}
