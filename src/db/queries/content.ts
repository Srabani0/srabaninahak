import "server-only";

import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { cache } from "react";

import { compareAchievements } from "@/lib/achievements";
import { isPlaceholderAsset, publicRow } from "@/lib/public-content";
import { looksLikePlaceholder } from "@/lib/site-config";

import { db } from "../client";
import * as s from "../schema";

/**
 * Public read queries. Every query filters to status = 'published' (or is_public for documents).
 * Wrapped in React `cache` for per-request de-duplication; pages themselves are ISR-cached and
 * revalidated by admin saves (revalidatePath), so no extra data cache is needed here.
 * Rows go through publicRow(), which hides `[TODO: …]` markers and seeded placeholder images;
 * draft preview skips it so the owner can see what is still missing.
 */

/* ───────────── Media ───────────── */

export const getMedia = cache(async (entityType: s.MediaEntity, entityId?: string) => {
  const where = entityId
    ? and(eq(s.media.entityType, entityType), eq(s.media.entityId, entityId))
    : eq(s.media.entityType, entityType);
  const rows = await db.select().from(s.media).where(where).orderBy(asc(s.media.sortOrder), asc(s.media.createdAt));
  return rows.filter((m) => !isPlaceholderAsset(m.url));
});

/* ───────────── Projects ───────────── */

export const getProjects = cache(async () =>
  (
    await db
      .select()
      .from(s.projects)
      .where(eq(s.projects.status, "published"))
      .orderBy(asc(s.projects.sortOrder), desc(s.projects.startDate))
  ).map((p) => publicRow(p)),
);

export const getFeaturedProjects = cache(async () => (await getProjects()).filter((p) => p.isFeatured));

/** `preview` (draft mode) also finds unpublished items. */
export const getProjectBySlug = cache(async (slug: string, preview = false) => {
  const all = await getProjects();
  const index = all.findIndex((p) => p.slug === slug);
  let project = all[index];
  if (preview) {
    [project] = await db.select().from(s.projects).where(eq(s.projects.slug, slug)).limit(1);
  }
  if (!project) return null;

  const [skills, media, achievements] = await Promise.all([
    db
      .select({ id: s.skills.id, name: s.skills.name, category: s.skills.category })
      .from(s.projectSkills)
      .innerJoin(s.skills, eq(s.projectSkills.skillId, s.skills.id))
      .where(and(eq(s.projectSkills.projectId, project.id), eq(s.skills.status, "published")))
      .orderBy(asc(s.skills.sortOrder)),
    getMedia("project", project.id),
    db
      .select({ slug: s.achievements.slug, title: s.achievements.title, level: s.achievements.level, outcome: s.achievements.outcome })
      .from(s.achievementProjects)
      .innerJoin(s.achievements, eq(s.achievementProjects.achievementId, s.achievements.id))
      .where(and(eq(s.achievementProjects.projectId, project.id), eq(s.achievements.status, "published"))),
  ]);

  // Wrap around so every case study has a next and previous.
  const prev = index >= 0 && all.length > 1 ? all[(index - 1 + all.length) % all.length] : undefined;
  const next = index >= 0 && all.length > 1 ? all[(index + 1) % all.length] : all[0];
  return { project, skills, media, achievements, prev, next };
});

/* ───────────── Achievements ───────────── */

/** Wins first, then by level, then newest (see compareAchievements) — the same order everywhere. */
export const getAchievements = cache(async () =>
  (await db.select().from(s.achievements).where(eq(s.achievements.status, "published"))).map((a) => publicRow(a)).sort(compareAchievements),
);

export const getAchievementBySlug = cache(async (slug: string, preview = false) => {
  const [row] = await db
    .select()
    .from(s.achievements)
    .where(preview ? eq(s.achievements.slug, slug) : and(eq(s.achievements.slug, slug), eq(s.achievements.status, "published")))
    .limit(1);
  if (!row) return null;
  const achievement = preview ? row : publicRow(row);
  const [media, projects] = await Promise.all([
    getMedia("achievement", achievement.id),
    db
      .select({ slug: s.projects.slug })
      .from(s.achievementProjects)
      .innerJoin(s.projects, eq(s.achievementProjects.projectId, s.projects.id))
      .where(and(eq(s.achievementProjects.achievementId, achievement.id), eq(s.projects.status, "published"))),
  ]);
  const linked = new Set(projects.map((p) => p.slug));
  return { achievement, media, projects: (await getProjects()).filter((p) => linked.has(p.slug)) };
});

/* ───────────── Experience ───────────── */

export const getExperiences = cache(async () =>
  (
    await db
      .select()
      .from(s.experiences)
      .where(eq(s.experiences.status, "published"))
      .orderBy(asc(s.experiences.sortOrder), desc(s.experiences.startDate))
  ).map((e) => publicRow(e)),
);

/* ───────────── Ventures ───────────── */

export const getVentures = cache(async () =>
  (await db.select().from(s.ventures).where(eq(s.ventures.status, "published")).orderBy(asc(s.ventures.sortOrder))).map((v) => publicRow(v)),
);

export const getVentureBySlug = cache(async (slug: string, preview = false) => {
  const [row] = await db
    .select()
    .from(s.ventures)
    .where(preview ? eq(s.ventures.slug, slug) : and(eq(s.ventures.slug, slug), eq(s.ventures.status, "published")))
    .limit(1);
  if (!row) return null;
  const venture = preview ? row : publicRow(row);
  return { venture, media: await getMedia("venture", venture.id) };
});

/* ───────────── Leadership / events ───────────── */

export const getEvents = cache(async () =>
  (
    await db
      .select()
      .from(s.events)
      .where(eq(s.events.status, "published"))
      .orderBy(asc(s.events.sortOrder), desc(s.events.date))
  ).map((e) => publicRow(e)),
);

export const getEventBySlug = cache(async (slug: string, preview = false) => {
  const [row] = await db
    .select()
    .from(s.events)
    .where(preview ? eq(s.events.slug, slug) : and(eq(s.events.slug, slug), eq(s.events.status, "published")))
    .limit(1);
  if (!row) return null;
  const event = preview ? row : publicRow(row);
  return { event, media: await getMedia("event", event.id) };
});

/* ───────────── Skills ───────────── */

export interface SkillWithProjects {
  id: string;
  name: string;
  category: s.SkillCategory;
  proficiency: number;
  icon: string | null;
  projects: { slug: string; title: string }[];
}

export const getSkillsWithProjects = cache(async (): Promise<SkillWithProjects[]> => {
  const [skillRows, links] = await Promise.all([
    db.select().from(s.skills).where(eq(s.skills.status, "published")).orderBy(asc(s.skills.sortOrder)),
    db
      .select({ skillId: s.projectSkills.skillId, slug: s.projects.slug, title: s.projects.title })
      .from(s.projectSkills)
      .innerJoin(s.projects, eq(s.projectSkills.projectId, s.projects.id))
      .where(eq(s.projects.status, "published"))
      .orderBy(asc(s.projects.sortOrder)),
  ]);
  return skillRows.map((sk) => ({
    id: sk.id,
    name: sk.name,
    category: sk.category,
    proficiency: sk.proficiency,
    icon: sk.icon,
    projects: links.filter((l) => l.skillId === sk.id).map(({ slug, title }) => ({ slug, title })),
  }));
});

/* ───────────── Gallery ───────────── */

export const getGallery = cache(async () => {
  const albums = await db
    .select()
    .from(s.galleryAlbums)
    .where(eq(s.galleryAlbums.status, "published"))
    .orderBy(asc(s.galleryAlbums.sortOrder));
  if (albums.length === 0) return { albums, photos: [] };
  const rows = await db
    .select()
    .from(s.media)
    .where(
      and(
        eq(s.media.entityType, "gallery_album"),
        inArray(
          s.media.entityId,
          albums.map((a) => a.id),
        ),
      ),
    )
    .orderBy(asc(s.media.sortOrder));
  // Albums with no real photo yet are left out entirely.
  const photos = rows.filter((m) => !isPlaceholderAsset(m.url));
  const filled = new Set(photos.map((m) => m.entityId));
  return { albums: albums.filter((a) => filled.has(a.id)), photos };
});

/* ───────────── Documents ───────────── */

export const getPublicDocuments = cache(async () =>
  (
    await db
      .select()
      .from(s.documents)
      .where(eq(s.documents.isPublic, true))
      .orderBy(asc(s.documents.category), asc(s.documents.sortOrder), desc(s.documents.issuedDate))
  ).filter((d) => !isPlaceholderAsset(d.fileUrl)),
);

/* ───────────── Blog ───────────── */

export const getBlogPosts = cache(async () =>
  (
    await db
    .select({
      id: s.blogPosts.id,
      title: s.blogPosts.title,
      slug: s.blogPosts.slug,
      excerpt: s.blogPosts.excerpt,
      coverImageUrl: s.blogPosts.coverImageUrl,
      coverImageAlt: s.blogPosts.coverImageAlt,
      tags: s.blogPosts.tags,
      readingMinutes: s.blogPosts.readingMinutes,
      publishedAt: s.blogPosts.publishedAt,
    })
    .from(s.blogPosts)
    .where(eq(s.blogPosts.status, "published"))
    .orderBy(desc(s.blogPosts.publishedAt))
  ).map((p) => publicRow(p)),
);

export const getBlogPostBySlug = cache(async (slug: string, preview = false) => {
  const [post] = await db
    .select()
    .from(s.blogPosts)
    .where(preview ? eq(s.blogPosts.slug, slug) : and(eq(s.blogPosts.slug, slug), eq(s.blogPosts.status, "published")))
    .limit(1);
  if (!post) return null;
  return preview ? post : publicRow(post);
});

/* ───────────── Testimonials ───────────── */

/**
 * Only published (approved) testimonials — and never seeded samples, even if one was published
 * by mistake. Zero results hides the "kind words" section entirely.
 */
export const getTestimonials = cache(async () =>
  (await db.select().from(s.testimonials).where(eq(s.testimonials.status, "published")).orderBy(asc(s.testimonials.sortOrder))).filter(
    (t) => t.quote.trim().length > 0 && !looksLikePlaceholder(t.name, t.role, t.company, t.quote) && !/^sample\b/i.test(t.name),
  ),
);
