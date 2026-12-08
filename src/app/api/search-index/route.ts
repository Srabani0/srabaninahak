import { getAchievements, getBlogPosts, getEvents, getProjects, getVentures } from "@/db/queries/content";
import { getSiteSettings } from "@/db/queries/settings";
import { mainNav, moreNav } from "@/lib/site";
import { formatMonthYear } from "@/lib/utils";
import type { SearchIndex, SearchItem } from "@/types/search";

/** Static JSON for the command palette, regenerated hourly or when the admin saves. */
export const revalidate = 3600;

export async function GET() {
  const [projects, achievements, ventures, events, posts, settings] = await Promise.all([
    getProjects(),
    getAchievements(),
    getVentures(),
    getEvents(),
    getBlogPosts(),
    getSiteSettings(),
  ]);

  const items: SearchItem[] = [
    { id: "page-home", group: "Pages", title: "Home", href: "/" },
    ...[...mainNav, ...moreNav].map((n) => ({ id: `page-${n.href}`, group: "Pages" as const, title: n.label, href: n.href })),
    ...projects.map((p) => ({
      id: `p-${p.slug}`,
      group: "Projects" as const,
      title: p.title,
      subtitle: p.summary,
      href: `/projects/${p.slug}`,
      keywords: [p.category, ...p.techStack].join(" "),
    })),
    ...achievements.map((a) => ({
      id: `a-${a.slug}`,
      group: "Achievements" as const,
      title: a.title,
      subtitle: [a.organizer, formatMonthYear(a.date)].filter(Boolean).join(" · "),
      href: `/achievements/${a.slug}`,
      keywords: `${a.level} ${a.category}`,
    })),
    ...ventures.map((v) => ({ id: `v-${v.slug}`, group: "Ventures" as const, title: v.name, subtitle: v.tagline, href: `/ventures/${v.slug}`, keywords: v.stage })),
    ...events.map((e) => ({ id: `e-${e.slug}`, group: "Leadership" as const, title: e.name, subtitle: e.role, href: `/leadership/${e.slug}` })),
    ...posts.map((b) => ({ id: `b-${b.slug}`, group: "Writing" as const, title: b.title, subtitle: b.excerpt, href: `/blog/${b.slug}`, keywords: b.tags.join(" ") })),
  ];

  const body: SearchIndex = {
    items,
    contact: {
      email: settings?.email ?? "",
      whatsappNumber: settings?.whatsappNumber ?? "",
      whatsappMessage: settings?.whatsappMessage ?? "",
      resumeUrl: settings?.resumeUrl ?? null,
    },
  };
  return Response.json(body);
}
