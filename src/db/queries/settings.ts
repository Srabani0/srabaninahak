import "server-only";

import { eq, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";

import { TAGS } from "@/lib/site";
import { publicRow } from "@/lib/public-content";
import { findPlaceholders } from "@/lib/site-config";
import { db } from "../client";
import { siteSettings, type SiteSettings } from "../schema";

export type PublicSettings = Omit<SiteSettings, "updatedAt">;

/**
 * Site settings singleton, cached until an admin save calls revalidateTag("settings").
 * (unstable_cache JSON-serialises results, so the Date column is dropped rather than turned into a string.)
 */
export const getSiteSettings = unstable_cache(
  async (): Promise<PublicSettings | null> => {
    const [row] = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
    if (!row) return null;
    const { updatedAt: _updatedAt, ...rest } = row;
    if (process.env.NODE_ENV === "development") {
      const found = findPlaceholders(rest);
      if (found.length) {
        console.warn(`[settings] ${found.length} placeholder value(s) — fix them in Admin → Settings:\n` + found.map((f) => `  ${f.path}: ${f.text}`).join("\n"));
      }
    }
    return publicRow(rest);
  },
  ["site-settings-v2"],
  { tags: [TAGS.settings] },
);

/**
 * Most recent change across all public content — the footer's "Last updated" date.
 * Returned as a plain YYYY-MM-DD string (UTC) so server and client always render identical text.
 */
export const getLastUpdated = unstable_cache(
  async (): Promise<string | null> => {
    const result = await db.execute<{ last: string | null }>(sql`
      SELECT to_char(GREATEST(
        (SELECT MAX(updated_at) FROM projects),
        (SELECT MAX(updated_at) FROM achievements),
        (SELECT MAX(updated_at) FROM experiences),
        (SELECT MAX(updated_at) FROM ventures),
        (SELECT MAX(updated_at) FROM events),
        (SELECT MAX(updated_at) FROM skills),
        (SELECT MAX(updated_at) FROM testimonials),
        (SELECT MAX(updated_at) FROM documents),
        (SELECT MAX(updated_at) FROM gallery_albums),
        (SELECT MAX(updated_at) FROM blog_posts),
        (SELECT MAX(updated_at) FROM site_settings)
      ) AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS last`);
    return result.rows[0]?.last ?? null;
  },
  ["last-updated-v2"],
  { tags: Object.values(TAGS), revalidate: 3600 },
);
