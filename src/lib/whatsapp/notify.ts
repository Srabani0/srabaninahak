import "server-only";

import type { ContactData } from "@/lib/validations/contact";

/**
 * Optional WhatsApp Cloud API alert to the owner's phone. Enabled only when
 * WHATSAPP_NOTIFY_ENABLED=true and the token/phone-number-id/recipient are set.
 *
 * WhatsApp only delivers free-form text inside a 24-hour customer-service window, so for
 * reliable alerts create an approved template with two body variables ({{1}} = sender,
 * {{2}} = preview) and set WHATSAPP_TEMPLATE_NAME (and optionally WHATSAPP_TEMPLATE_LANG).
 */
export function whatsappNotifyEnabled(): boolean {
  return (
    process.env.WHATSAPP_NOTIFY_ENABLED === "true" &&
    Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_TO_NUMBER)
  );
}

export async function notifyOwnerOnWhatsApp(data: ContactData): Promise<void> {
  if (!whatsappNotifyEnabled()) return;
  const to = process.env.WHATSAPP_TO_NUMBER!.replace(/\D/g, "");
  const preview = `${data.subject ? `${data.subject} — ` : ""}${data.message}`.replace(/\s+/g, " ").slice(0, 200);
  const sender = `${data.name} (${data.email}${data.phone ? `, ${data.phone}` : ""})`;
  const template = process.env.WHATSAPP_TEMPLATE_NAME?.trim();

  const payload = template
    ? {
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: template,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG?.trim() || "en_US" },
          components: [{ type: "body", parameters: [{ type: "text", text: sender.slice(0, 200) }, { type: "text", text: preview }] }],
        },
      }
    : {
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: `✉ New portfolio message\nFrom: ${sender}${data.preferWhatsapp ? "\n(prefers a WhatsApp reply)" : ""}\n\n${preview}` },
      };

  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error("[whatsapp] alert failed", res.status, await res.text().catch(() => ""));
  } catch (error) {
    console.error("[whatsapp] alert failed", error);
  }
}
