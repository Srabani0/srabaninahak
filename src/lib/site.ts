/** Production address used when nothing else is configured. Switch domains with NEXT_PUBLIC_SITE_URL. */
export const DEFAULT_SITE_URL = "https://srabaninahak.vercel.app";

/**
 * Absolute base URL for canonicals, Open Graph, the sitemap and robots.txt.
 * Order: NEXT_PUBLIC_SITE_URL → Vercel's production domain → DEFAULT_SITE_URL.
 * A localhost value is ignored on Vercel, so a copied .env can never leak "localhost" into
 * production metadata again. Local `next dev` without the variable uses localhost.
 */
function resolveSiteUrl(): string {
  const onVercel = Boolean(process.env.VERCEL);
  const isLocal = (u: string) => /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?/i.test(u);
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit && !(onVercel && isLocal(explicit))) return explicit;
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) return `https://${vercelProd.replace(/^https?:\/\//, "")}`;
  if (process.env.NODE_ENV === "development") return "http://localhost:3000";
  return DEFAULT_SITE_URL;
}

export const siteUrl = resolveSiteUrl().replace(/\/$/, "");

export interface NavItem {
  href: string;
  label: string;
}

/** Primary navigation (public). Admin is intentionally never linked. */
export const mainNav: readonly NavItem[] = [
  { href: "/projects", label: "Work" },
  { href: "/about", label: "About" },
  { href: "/achievements", label: "Achievements" },
  { href: "/ventures", label: "Ventures" },
  { href: "/contact", label: "Contact" },
];

export const moreNav: readonly NavItem[] = [
  { href: "/experience", label: "Experience" },
  { href: "/leadership", label: "Leadership" },
  { href: "/skills", label: "Skills" },
  { href: "/creative", label: "Creative" },
  { href: "/gallery", label: "Gallery" },
  { href: "/documents", label: "Documents" },
  { href: "/blog", label: "Blog" },
  { href: "/resume", label: "Resume" },
];

/** Cache tags used with revalidateTag() from admin actions. */
export const TAGS = {
  settings: "settings",
  projects: "projects",
  achievements: "achievements",
  experiences: "experiences",
  ventures: "ventures",
  events: "events",
  skills: "skills",
  gallery: "gallery",
  documents: "documents",
  blog: "blog",
  testimonials: "testimonials",
  media: "media",
} as const;

/** Résumé shipped with the site; used until a newer PDF is uploaded in Admin → Settings → Résumé. */
export const DEFAULT_RESUME_PDF = "/files/Srabani-Nahak-Resume.pdf";

/** Stable address every "Resume" button points to (see app/resume.pdf/route.ts). */
export const RESUME_HREF = "/resume.pdf";
