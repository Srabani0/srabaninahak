import { Link, Section, Text } from "@react-email/components";

import { EmailLayout, INK, MUTED, styles } from "./layout";

export interface ContactAutoReplyProps {
  firstName: string;
  ownerName: string;
  preferWhatsapp: boolean;
  siteUrl: string;
  whatsappUrl: string | null;
  accent: string;
}

/**
 * Confirmation sent to the visitor. Deliberately repeats nothing they typed (apart from their first
 * name), so the form can't be abused to relay arbitrary text to any address from this domain.
 */
export function ContactAutoReplyEmail(p: ContactAutoReplyProps) {
  return (
    <EmailLayout
      preview={`Thanks ${p.firstName} — your message reached ${p.ownerName}.`}
      kicker="message received ✓"
      accent={p.accent}
      footer={
        <>
          <Text style={{ margin: "0 0 6px", fontSize: 12 }}>
            You&apos;re getting this because you used the contact form on{" "}
            <Link href={p.siteUrl} style={{ color: MUTED }}>
              {p.siteUrl.replace(/^https?:\/\//, "")}
            </Link>
            . This is a one-off confirmation — no mailing lists.
          </Text>
          <Text style={{ margin: 0, fontSize: 12 }}>Didn&apos;t send this? You can ignore it.</Text>
        </>
      }
    >
      <Text style={styles.h1}>Thanks, {p.firstName}!</Text>
      <Text style={styles.p}>
        Your note landed safely in my inbox. I read every message myself and usually reply within two working days
        {p.preferWhatsapp ? " — on WhatsApp, as you asked." : "."}
      </Text>
      <Section>
        <Link href={p.siteUrl} style={styles.button(p.accent, INK)}>
          Back to the portfolio
        </Link>
        {p.whatsappUrl && (
          <Link href={p.whatsappUrl} style={styles.button("#ffffff", INK)}>
            Something urgent? WhatsApp
          </Link>
        )}
      </Section>
      <Text style={{ ...styles.p, marginTop: 12 }}>
        Talk soon,
        <br />
        {p.ownerName}
      </Text>
    </EmailLayout>
  );
}

ContactAutoReplyEmail.PreviewProps = {
  firstName: "Ananya",
  ownerName: "Srabani",
  preferWhatsapp: false,
  siteUrl: "https://srabaninahak.vercel.app",
  whatsappUrl: "https://wa.me/918488082783",
  accent: "#FF5A3C",
} satisfies ContactAutoReplyProps;

export default ContactAutoReplyEmail;
