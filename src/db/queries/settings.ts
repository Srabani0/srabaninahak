import "server-only";

import { eq, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";

import { TAGS } from "@/lib/site";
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
    return rest;
  },
  ["site-settings"],
  { tags: [TAGS.settings] },
);

/** Most recent update across public content — shown as "last updated" in the footer. */
export const getLastUpdated = unstable_cache(
  async (): Promise<string | null> => {
    const result = await db.execute<{ last: string | null }>(sql`
      SELECT GREATEST(
        (SELECT MAX(updated_at) FROM projects),
        (SELECT MAX(updated_at) FROM achievements),
        (SELECT MAX(updated_at) FROM ventures),
        (SELECT MAX(updated_at) FROM events),
        (SELECT MAX(updated_at) FROM blog_posts),
        (SELECT MAX(updated_at) FROM site_settings)
      ) AS last`);
    return result.rows[0]?.last ?? null;
  },
  ["last-updated"],
  { tags: Object.values(TAGS), revalidate: 3600 },
);
