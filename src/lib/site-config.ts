/**
 * Central identity & contact defaults.
 *
 * The LIVE values are edited in Admin → Settings (stored in the site_settings row) and every
 * component reads them from there via getSiteSettings(). The values below are only:
 *   - the seed for a fresh database (npm run db:seed), and
 *   - a fallback while settings are missing,
 * so there is exactly one place in code that knows the real contact details.
 * Client-safe: no server imports.
 */
export const SITE_DEFAULTS = {
  ownerName: "Srabani Nahak",
  headline: "Full-Stack Developer · UI/UX Designer · Startup Founder",
  email: "srabaninahak664@gmail.com",
  /** Digits only, with country code (wa.me format). */
  whatsappNumber: "918488082783",
  whatsappMessage: "Hi Srabani! I found your portfolio and would love to chat about…",
  location: "Brahmapur, Odisha, India",
  linkedinUrl: "https://www.linkedin.com/in/srabani-nahak",
  githubUrl: "https://github.com/Srabani0",
  availabilityNote: "Open to remote internships, freelance projects and collaborations",
  lookingFor: "Open to remote internships — UI/UX design, full-stack web development, prompt engineering · Graduating 2028",
  description:
    "Srabani Nahak — UI/UX designer and full-stack developer from Odisha, India. Case studies that go from sketch to shipped: design, frontend, backend and QA.",
} as const;

/**
 * Strings that must never reach production. Checked by `npm run check:placeholders`
 * (runs before every build) and at runtime in development by getSiteSettings().
 */
export const PLACEHOLDER_PATTERNS: { label: string; re: RegExp }[] = [
  { label: "[SURNAME]", re: /\[SURNAME\]/i },
  { label: "[EMAIL]", re: /\[EMAIL\]/i },
  { label: "[LINKEDIN]", re: /\[LINKEDIN\]/i },
  { label: "[GITHUB]", re: /\[GITHUB\]/i },
  { label: "example.com address", re: /@example\.com/i },
  { label: "fake phone 0000000000", re: /0000000000/ },
  { label: "\"Sample …\"", re: /\bSample (Mentor|Teammate|Client|Course|metric)\b/i },
  { label: "\"Replace in /admin\"", re: /Replace in \/admin/i },
  { label: "Lorem ipsum", re: /\bLorem ipsum\b/i },
  { label: "sample metric note", re: /sample metric/i },
];

/** Every placeholder found anywhere inside a value (strings, arrays, nested objects). */
export function findPlaceholders(value: unknown, path = ""): { path: string; label: string; text: string }[] {
  if (typeof value === "string") {
    return PLACEHOLDER_PATTERNS.filter((p) => p.re.test(value)).map((p) => ({ path, label: p.label, text: value.slice(0, 120) }));
  }
  if (Array.isArray(value)) return value.flatMap((v, i) => findPlaceholders(v, `${path}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => findPlaceholders(v, path ? `${path}.${k}` : k));
  }
  return [];
}

/** True for seeded sample testimonials etc. that must never be shown publicly. */
export function looksLikePlaceholder(...values: (string | null | undefined)[]): boolean {
  return values.some((v) => typeof v === "string" && findPlaceholders(v).length > 0);
}
