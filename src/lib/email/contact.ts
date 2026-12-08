import "server-only";

import { Resend } from "resend";

import { ContactAutoReplyEmail } from "@/emails/contact-auto-reply";
import { ContactNotificationEmail } from "@/emails/contact-notification";
import type { PublicSettings } from "@/db/queries/settings";
import { siteUrl } from "@/lib/site";
import { whatsappLink } from "@/lib/utils";
import type { ContactData } from "@/lib/validations/contact";

export function emailEnabled(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_FROM_EMAIL);
}

/** Header-safe single line (no CR/LF), trimmed to a sane length. */
const headerSafe = (s: string, max = 120) => s.replace(/[\r\n]+/g, " ").slice(0, max);

/**
 * Owner notification (Reply-To = sender) + visitor auto-reply. Each send is independent:
 * one failing never blocks the other, and failures are logged, not thrown — the message
 * is already safe in the database.
 */
export async function sendContactEmails(data: ContactData, settings: PublicSettings | null): Promise<void> {
  if (!emailEnabled()) {
    console.info("[contact] RESEND_API_KEY / CONTACT_FROM_EMAIL not set — skipping emails (message saved to inbox).");
    return;
  }
  const resend = new Resend(process.env.RESEND_API_KEY);
  const from = process.env.CONTACT_FROM_EMAIL!;
  const to = process.env.CONTACT_TO_EMAIL || settings?.email;
  const ownerName = settings?.ownerName ?? "Srabani";
  const accent = settings?.accentColor ?? "#FF5A3C";
  const firstName = data.name.split(" ")[0] ?? data.name;
  const phoneDigits = data.phone.replace(/\D/g, "");
  const subjectLine = data.subject || `Message from ${data.name}`;
  const ownerWa = settings?.whatsappNumber ? whatsappLink(settings.whatsappNumber, settings.whatsappMessage) : null;

  const tasks: Promise<unknown>[] = [];

  if (to) {
    const replyBody = `Hi ${firstName},\n\nThanks for reaching out!\n\n\n— ${ownerName}`;
    tasks.push(
      resend.emails
        .send({
          from,
          to,
          replyTo: data.email,
          subject: headerSafe(`✉ ${subjectLine} — ${data.name}`),
          react: ContactNotificationEmail({
            name: data.name,
            email: data.email,
            phone: data.phone || null,
            subject: data.subject,
            message: data.message,
            preferWhatsapp: data.preferWhatsapp,
            receivedAt: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }),
            inboxUrl: `${siteUrl}/admin/messages`,
            replyMailto: `mailto:${data.email}?subject=${encodeURIComponent(`Re: ${subjectLine}`)}&body=${encodeURIComponent(replyBody)}`,
            whatsappUrl: phoneDigits ? whatsappLink(phoneDigits, `Hi ${firstName}! This is ${ownerName} — thanks for your message.`) : null,
            accent,
          }),
          text: [
            `New message from ${data.name} <${data.email}>`,
            data.phone ? `Phone/WhatsApp: ${data.phone}${data.preferWhatsapp ? " (prefers WhatsApp)" : ""}` : "",
            data.subject ? `Subject: ${data.subject}` : "",
            "",
            data.message,
            "",
            `Inbox: ${siteUrl}/admin/messages`,
          ]
            .filter((l, i) => l !== "" || i > 2)
            .join("\n"),
        })
        .then(({ error }) => error && console.error("[contact] owner email failed", error)),
    );
  } else {
    console.warn("[contact] No CONTACT_TO_EMAIL or settings email — owner notification skipped.");
  }

  tasks.push(
    resend.emails
      .send({
        from,
        to: data.email,
        ...(to ? { replyTo: to } : {}),
        subject: headerSafe(`Thanks for your message, ${firstName}!`),
        react: ContactAutoReplyEmail({
          firstName,
          ownerName,
          preferWhatsapp: data.preferWhatsapp,
          siteUrl,
          whatsappUrl: ownerWa,
          accent,
        }),
        text: `Hi ${firstName},\n\nThanks for your message — it reached me safely. I usually reply within two working days${data.preferWhatsapp ? " on WhatsApp, as you asked" : ""}.\n\nTalk soon,\n${ownerName}\n${siteUrl}`,
      })
      .then(({ error }) => error && console.error("[contact] auto-reply failed", error)),
  );

  await Promise.allSettled(tasks);
}
