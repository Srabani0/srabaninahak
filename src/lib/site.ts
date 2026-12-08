export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Primary navigation (public). Admin is intentionally never linked. */
export const mainNav = [
  { href: "/projects", label: "Work" },
  { href: "/about", label: "About" },
  { href: "/achievements", label: "Achievements" },
  { href: "/ventures", label: "Ventures" },
  { href: "/contact", label: "Contact" },
] as const;

export const moreNav = [
  { href: "/experience", label: "Experience" },
  { href: "/leadership", label: "Leadership" },
  { href: "/skills", label: "Skills" },
  { href: "/creative", label: "Creative" },
  { href: "/gallery", label: "Gallery" },
  { href: "/documents", label: "Documents" },
  { href: "/blog", label: "Blog" },
  { href: "/resume", label: "Resume" },
] as const;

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
