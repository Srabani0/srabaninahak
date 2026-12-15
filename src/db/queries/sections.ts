import "server-only";

import { cache } from "react";

import { mainNav, moreNav, type NavItem } from "@/lib/site";
import { getAchievements, getBlogPosts, getEvents, getExperiences, getGallery, getMedia, getProjects, getPublicDocuments, getSkillsWithProjects, getVentures } from "./content";
import { getSiteSettings } from "./settings";

/** Curated posts (Admin → Settings → Creative) that have a real image. */
export const getCreativePosts = cache(async () => ((await getSiteSettings())?.creativePosts ?? []).filter((p) => p.image?.url));

/**
 * Pages that have nothing real to show yet. They are left out of the navbar, footer, command
 * palette and sitemap (and marked noindex) and come back on their own as soon as the admin has
 * one real item — see lib/public-content.ts for what counts as real.
 */
export const getEmptySections = cache(async (): Promise<ReadonlySet<string>> => {
  const [projects, achievements, ventures, experiences, events, skills, media, posts, gallery, documents, blog] = await Promise.all([
    getProjects(),
    getAchievements(),
    getVentures(),
    getExperiences(),
    getEvents(),
    getSkillsWithProjects(),
    getMedia("creative"),
    getCreativePosts(),
    getGallery(),
    getPublicDocuments(),
    getBlogPosts(),
  ]);
  const counts: Record<string, number> = {
    "/projects": projects.length,
    "/achievements": achievements.length,
    "/ventures": ventures.length,
    "/experience": experiences.length,
    "/leadership": events.length,
    "/skills": skills.length,
    "/creative": media.length + posts.length,
    "/gallery": gallery.photos.length,
    "/documents": documents.length,
    "/blog": blog.length,
  };
  return new Set(Object.keys(counts).filter((href) => counts[href] === 0));
});

export const getNavigation = cache(async (): Promise<{ main: NavItem[]; more: NavItem[] }> => {
  const empty = await getEmptySections();
  return { main: mainNav.filter((n) => !empty.has(n.href)), more: moreNav.filter((n) => !empty.has(n.href)) };
});

/** Metadata `robots` for a listing page: noindex while the section is empty. */
export async function sectionRobots(href: string) {
  return (await getEmptySections()).has(href) ? { index: false, follow: true } : undefined;
}
