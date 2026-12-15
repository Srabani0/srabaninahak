import type { MetadataRoute } from "next";

import { getAchievements, getBlogPosts, getEvents, getProjects, getVentures } from "@/db/queries/content";
import { getNavigation } from "@/db/queries/sections";
import { siteUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, achievements, ventures, events, posts, nav] = await Promise.all([getProjects(), getAchievements(), getVentures(), getEvents(), getBlogPosts(), getNavigation()]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: "weekly", priority: 1 },
    ...[...nav.main, ...nav.more].map((n) => ({ url: `${siteUrl}${n.href}`, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];

  const entries = <T extends { slug: string; updatedAt?: Date | null }>(base: string, items: T[], priority: number) =>
    items.map((i) => ({ url: `${siteUrl}/${base}/${i.slug}`, lastModified: i.updatedAt ?? undefined, changeFrequency: "monthly" as const, priority }));

  return [
    ...staticRoutes,
    ...entries("projects", projects, 0.8),
    ...entries("achievements", achievements, 0.6),
    ...entries("ventures", ventures, 0.7),
    ...entries("leadership", events, 0.6),
    ...posts.map((p) => ({ url: `${siteUrl}/blog/${p.slug}`, lastModified: p.publishedAt ?? undefined, changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
