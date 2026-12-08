import "server-only";

import { asc, desc, sql, type SQL } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { revalidatePath, revalidateTag } from "next/cache";

import { db } from "@/db/client";
import * as s from "@/db/schema";
import { TAGS } from "@/lib/site";

import type { Option } from "./fields";
import { RESOURCES, type ResourceKey } from "./resources";

/** Columns every managed table is guaranteed to have (or that we check for before use). */
type AnyTable = PgTable & {
  id: PgColumn;
  sortOrder: PgColumn;
  updatedAt: PgColumn;
  createdAt: PgColumn;
};

export const TABLES: Record<ResourceKey, AnyTable> = {
  projects: s.projects,
  achievements: s.achievements,
  experiences: s.experiences,
  ventures: s.ventures,
  events: s.events,
  skills: s.skills,
  gallery: s.galleryAlbums,
  documents: s.documents,
  blog: s.blogPosts,
  testimonials: s.testimonials,
};

const RESOURCE_TAG: Record<ResourceKey, string> = {
  projects: TAGS.projects,
  achievements: TAGS.achievements,
  experiences: TAGS.experiences,
  ventures: TAGS.ventures,
  events: TAGS.events,
  skills: TAGS.skills,
  gallery: TAGS.gallery,
  documents: TAGS.documents,
  blog: TAGS.blog,
  testimonials: TAGS.testimonials,
};

export function column(table: AnyTable, name: string): PgColumn | undefined {
  const c = (table as unknown as Record<string, unknown>)[name];
  return c && typeof c === "object" && "columnType" in c ? (c as PgColumn) : undefined;
}

export function listOrder(key: ResourceKey): SQL[] {
  const t = TABLES[key];
  if (key === "blog") return [sql`${s.blogPosts.publishedAt} DESC NULLS FIRST`, desc(t.createdAt)];
  if (key === "skills") return [asc(s.skills.category), asc(t.sortOrder)];
  return [asc(t.sortOrder), desc(t.createdAt)];
}

/**
 * Content is cross-linked everywhere (home features projects, the palette indexes everything,
 * OG images and the sitemap read titles), so a save refreshes the whole public site rather than
 * guessing at dependants. Pages regenerate lazily on their next visit, so this is cheap.
 */
export function revalidatePublic(key?: ResourceKey) {
  if (key) revalidateTag(RESOURCE_TAG[key]);
  else revalidateTag(TAGS.settings);
  revalidatePath("/", "layout");
  revalidatePath("/api/search-index");
  revalidatePath("/sitemap.xml");
}

/** Options for relation pickers. */
export async function relationOptions(source: "skills" | "projects"): Promise<Option[]> {
  if (source === "skills") {
    const rows = await db
      .select({ id: s.skills.id, name: s.skills.name, category: s.skills.category })
      .from(s.skills)
      .orderBy(asc(s.skills.category), asc(s.skills.sortOrder));
    return rows.map((r) => ({ value: r.id, label: `${r.name} · ${r.category}` }));
  }
  const rows = await db.select({ id: s.projects.id, title: s.projects.title }).from(s.projects).orderBy(asc(s.projects.sortOrder));
  return rows.map((r) => ({ value: r.id, label: r.title }));
}

/** Where a Cloudinary asset is still used (entity columns or media rows), as human-readable labels. */
export async function assetUsage(publicId: string, exceptMediaId?: string): Promise<string[]> {
  // Escape LIKE wildcards; public IDs may contain underscores.
  const like = `%${publicId.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const result = await db.execute<{ label: string }>(sql`
    SELECT 'Project: ' || title AS label FROM projects WHERE cover_public_id = ${publicId}
    UNION ALL SELECT 'Achievement: ' || title FROM achievements WHERE cover_public_id = ${publicId} OR certificate_public_id = ${publicId}
    UNION ALL SELECT 'Experience: ' || company FROM experiences WHERE logo_public_id = ${publicId}
    UNION ALL SELECT 'Venture: ' || name FROM ventures WHERE cover_public_id = ${publicId}
    UNION ALL SELECT 'Leadership: ' || name FROM events WHERE cover_public_id = ${publicId}
    UNION ALL SELECT 'Album: ' || title FROM gallery_albums WHERE cover_public_id = ${publicId}
    UNION ALL SELECT 'Document: ' || title FROM documents WHERE public_id = ${publicId}
    UNION ALL SELECT 'Post: ' || title FROM blog_posts WHERE cover_public_id = ${publicId}
    UNION ALL SELECT 'Testimonial: ' || name FROM testimonials WHERE avatar_public_id = ${publicId}
    UNION ALL SELECT 'Settings: profile photo' FROM site_settings WHERE photo_public_id = ${publicId}
    UNION ALL SELECT 'Settings: hero photo' FROM site_settings WHERE hero_photo_public_id = ${publicId}
    UNION ALL SELECT 'Settings: résumé' FROM site_settings WHERE resume_public_id = ${publicId}
    UNION ALL SELECT 'Project text: ' || title FROM projects
      WHERE concat(content::text, problem::text, process::text, build::text, testing::text, results::text) LIKE ${like}
    UNION ALL SELECT 'Achievement text: ' || title FROM achievements WHERE content::text LIKE ${like}
    UNION ALL SELECT 'Experience text: ' || company FROM experiences WHERE content::text LIKE ${like}
    UNION ALL SELECT 'Venture text: ' || name FROM ventures WHERE content::text LIKE ${like}
    UNION ALL SELECT 'Leadership text: ' || name FROM events WHERE content::text LIKE ${like}
    UNION ALL SELECT 'Post body: ' || title FROM blog_posts WHERE content::text LIKE ${like}
    UNION ALL SELECT 'Settings: about text' FROM site_settings WHERE about_long::text LIKE ${like}
    UNION ALL SELECT 'Gallery of a ' || replace(entity_type::text, '_', ' ') FROM media
      WHERE public_id = ${publicId} AND entity_type IS NOT NULL ${exceptMediaId ? sql`AND id <> ${exceptMediaId}` : sql``}
  `);
  return result.rows.map((r) => r.label);
}

export { RESOURCES };
