import "server-only";

import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { cache } from "react";

import { compareAchievements } from "@/lib/achievements";
import { looksLikePlaceholder } from "@/lib/site-config";

import { db } from "../client";
import * as s from "../schema";

/**
 * Public read queries. Every query filters to status = 'published' (or is_public for documents).
 * Wrapped in React `cache` for per-request de-duplication; pages themselves are ISR-cached and
 * revalidated by admin saves (revalidatePath), so no extra data cache is needed here.
 */

/* ───────────── Media ───────────── */

export const getMedia = cache(async (entityType: s.MediaEntity, entityId?: string) => {
  const where = entityId
    ? and(eq(s.media.entityType, entityType), eq(s.media.entityId, entityId))
    : eq(s.media.entityType, entityType);
  return db.select().from(s.media).where(where).orderBy(asc(s.media.sortOrder), asc(s.media.createdAt));
});

/* ───────────── Projects ───────────── */

export const getProjects = cache(async () =>
  db
    .select()
    .from(s.projects)
    .where(eq(s.projects.status, "published"))
    .orderBy(asc(s.projects.sortOrder), desc(s.projects.startDate)),
);

export const getFeaturedProjects = cache(async () => (await getProjects()).filter((p) => p.isFeatured));

/** `preview` (draft mode) also finds unpublished items. */
export const getProjectBySlug = cache(async (slug: string, preview = false) => {
  const all = await getProjects();
  let index = all.findIndex((p) => p.slug === slug);
  let project = all[index];
  if (!project && preview) {
    [project] = await db.select().from(s.projects).where(eq(s.projects.slug, slug)).limit(1);
    index = -1;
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
  (await db.select().from(s.achievements).where(eq(s.achievements.status, "published"))).sort(compareAchievements),
);

export const getAchievementBySlug = cache(async (slug: string, preview = false) => {
  const [achievement] = await db
    .select()
    .from(s.achievements)
    .where(preview ? eq(s.achievements.slug, slug) : and(eq(s.achievements.slug, slug), eq(s.achievements.status, "published")))
    .limit(1);
  if (!achievement) return null;
  const [media, projects] = await Promise.all([
    getMedia("achievement", achievement.id),
    db
      .select({ slug: s.projects.slug, title: s.projects.title, summary: s.projects.summary, coverImageUrl: s.projects.coverImageUrl, coverImageAlt: s.projects.coverImageAlt })
      .from(s.achievementProjects)
      .innerJoin(s.projects, eq(s.achievementProjects.projectId, s.projects.id))
      .where(and(eq(s.achievementProjects.achievementId, achievement.id), eq(s.projects.status, "published"))),
  ]);
  return { achievement, media, projects };
});

/* ───────────── Experience ───────────── */

export const getExperiences = cache(async () =>
  db
    .select()
    .from(s.experiences)
    .where(eq(s.experiences.status, "published"))
    .orderBy(asc(s.experiences.sortOrder), desc(s.experiences.startDate)),
);

/* ───────────── Ventures ───────────── */

export const getVentures = cache(async () =>
  db.select().from(s.ventures).where(eq(s.ventures.status, "published")).orderBy(asc(s.ventures.sortOrder)),
);

export const getVentureBySlug = cache(async (slug: string, preview = false) => {
  const [venture] = await db
    .select()
    .from(s.ventures)
    .where(preview ? eq(s.ventures.slug, slug) : and(eq(s.ventures.slug, slug), eq(s.ventures.status, "published")))
    .limit(1);
  if (!venture) return null;
  return { venture, media: await getMedia("venture", venture.id) };
});

/* ───────────── Leadership / events ───────────── */

export const getEvents = cache(async () =>
  db
    .select()
    .from(s.events)
    .where(eq(s.events.status, "published"))
    .orderBy(asc(s.events.sortOrder), desc(s.events.date)),
);

export const getEventBySlug = cache(async (slug: string, preview = false) => {
  const [event] = await db
    .select()
    .from(s.events)
    .where(preview ? eq(s.events.slug, slug) : and(eq(s.events.slug, slug), eq(s.events.status, "published")))
    .limit(1);
  if (!event) return null;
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
  const photos = await db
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
  return { albums, photos };
});

/* ───────────── Documents ───────────── */

export const getPublicDocuments = cache(async () =>
  db
    .select()
    .from(s.documents)
    .where(eq(s.documents.isPublic, true))
    .orderBy(asc(s.documents.category), asc(s.documents.sortOrder), desc(s.documents.issuedDate)),
);

/* ───────────── Blog ───────────── */

export const getBlogPosts = cache(async () =>
  db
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
    .orderBy(desc(s.blogPosts.publishedAt)),
);

export const getBlogPostBySlug = cache(async (slug: string, preview = false) => {
  const [post] = await db
    .select()
    .from(s.blogPosts)
    .where(preview ? eq(s.blogPosts.slug, slug) : and(eq(s.blogPosts.slug, slug), eq(s.blogPosts.status, "published")))
    .limit(1);
  return post ?? null;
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
