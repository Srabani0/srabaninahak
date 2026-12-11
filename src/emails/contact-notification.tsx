import { Link, Section, Text } from "@react-email/components";

import { EmailLayout, INK, styles } from "./layout";

export interface ContactNotificationProps {
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  preferWhatsapp: boolean;
  receivedAt: string;
  inboxUrl: string;
  replyMailto: string;
  whatsappUrl: string | null;
  accent: string;
}

/** Sent to the site owner for every new message. Reply-To is the sender, so "Reply" just works. */
export function ContactNotificationEmail(p: ContactNotificationProps) {
  return (
    <EmailLayout
      preview={`${p.name}: ${p.subject || p.message.slice(0, 80)}`}
      kicker="new note in the mailbox ✉"
      accent={p.accent}
      footer={
        <Text style={{ margin: 0, fontSize: 12 }}>
          Received {p.receivedAt} via your portfolio contact form. Hit reply to answer {p.name.split(" ")[0]} directly.
        </Text>
      }
    >
      <Text style={styles.h1}>{p.subject || `Message from ${p.name}`}</Text>
      {p.preferWhatsapp && (
        <Text style={{ ...styles.p, backgroundColor: "#dcf8e6", border: `2px solid ${INK}`, borderRadius: 10, padding: "8px 12px", fontWeight: 700 }}>
          Prefers a reply on WhatsApp
        </Text>
      )}
      <Section>
        <Text style={styles.label}>From</Text>
        <Text style={styles.value}>
          {p.name} · <Link href={`mailto:${p.email}`} style={{ color: INK }}>{p.email}</Link>
        </Text>
        {p.phone && (
          <>
            <Text style={styles.label}>Phone / WhatsApp</Text>
            <Text style={styles.value}>{p.phone}</Text>
          </>
        )}
        <Text style={styles.label}>Message</Text>
        <Text style={styles.quote}>{p.message}</Text>
      </Section>
      <Section>
        <Link href={p.replyMailto} style={styles.button(p.accent, INK)}>
          Reply by email
        </Link>
        {p.whatsappUrl && (
          <Link href={p.whatsappUrl} style={styles.button("#25D366", "#0b1f10")}>
            Reply on WhatsApp
          </Link>
        )}
        <Link href={p.inboxUrl} style={styles.button("#ffffff", INK)}>
          Open inbox
        </Link>
      </Section>
    </EmailLayout>
  );
}

ContactNotificationEmail.PreviewProps = {
  name: "Ananya Rao",
  email: "ananya.visitor@gmail.com",
  phone: "+91 90000 00000",
  subject: "Internship opportunity",
  message: "Hi Srabani!\n\nWe loved your FoundFlow case study and would like to chat about a design internship.",
  preferWhatsapp: true,
  receivedAt: "7 Dec 2026, 10:42",
  inboxUrl: "https://srabaninahak.vercel.app/admin/messages",
  replyMailto: "mailto:ananya.visitor@gmail.com",
  whatsappUrl: "https://wa.me/918488082783",
  accent: "#FF5A3C",
} satisfies ContactNotificationProps;

export default ContactNotificationEmail;
