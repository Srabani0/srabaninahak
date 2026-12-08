import { Body, Container, Head, Hr, Html, Preview, Section, Text } from "@react-email/components";

/** Shared email frame: paper background, ink border card, hand-written kicker. */

export const INK = "#1A1A1A";
export const PAPER = "#F6F1E7";
export const MUTED = "#5f5a52";

const fontStack = "'Helvetica Neue', Helvetica, Arial, sans-serif";

export function EmailLayout({ preview, kicker, accent, children, footer }: { preview: string; kicker: string; accent: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light only" />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: PAPER, margin: 0, padding: "32px 12px", fontFamily: fontStack, color: INK }}>
        <Container style={{ maxWidth: 560, margin: "0 auto" }}>
          <Text style={{ margin: "0 0 10px 4px", fontFamily: "'Comic Sans MS', 'Segoe Print', cursive", fontSize: 20, color: darken(accent) }}>{kicker}</Text>
          <Section style={{ backgroundColor: "#ffffff", border: `2px solid ${INK}`, borderRadius: 18, padding: "28px 28px 24px", boxShadow: `5px 5px 0 0 ${INK}` }}>{children}</Section>
          <Hr style={{ borderColor: "#d9d2c3", margin: "28px 0 14px" }} />
          <Section style={{ fontSize: 12, color: MUTED, padding: "0 4px" }}>{footer}</Section>
        </Container>
      </Body>
    </Html>
  );
}

export const styles = {
  h1: { fontSize: 24, lineHeight: "30px", fontWeight: 700, margin: "0 0 12px" },
  p: { fontSize: 15, lineHeight: "24px", margin: "0 0 14px" },
  label: { fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase" as const, color: MUTED, margin: "0 0 2px", fontFamily: "'Courier New', monospace" },
  value: { fontSize: 15, lineHeight: "22px", margin: "0 0 14px" },
  quote: {
    fontSize: 15,
    lineHeight: "24px",
    margin: "6px 0 20px",
    padding: "14px 16px",
    backgroundColor: PAPER,
    borderLeft: `4px solid ${INK}`,
    borderRadius: 8,
    whiteSpace: "pre-wrap" as const,
  },
  button: (bg: string, fg: string) => ({
    display: "inline-block",
    backgroundColor: bg,
    color: fg,
    border: `2px solid ${INK}`,
    borderRadius: 12,
    padding: "11px 18px",
    fontSize: 14,
    fontWeight: 700,
    textDecoration: "none",
    marginRight: 8,
    marginBottom: 8,
  }),
};

/** Accent at ~62% toward black — the same AA-safe "accent-ink" the site uses for text. */
export function darken(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return INK;
  const n = parseInt(m[1]!, 16);
  const ch = (shift: number) => Math.round(((n >> shift) & 255) * 0.62);
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("")}`;
}
