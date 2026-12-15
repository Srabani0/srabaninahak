"use server";

import { eq } from "drizzle-orm";

import { db } from "@/db/client";
import { siteSettings } from "@/db/schema";
import type { ActionResult } from "@/lib/admin/actions";
import { revalidatePublic } from "@/lib/admin/server";
import { statsSchema } from "@/lib/validations/stats";
import { requireAdmin } from "@/lib/auth/server";

/** Saves the home-page stats strip (order = display order). An empty list hides the section. */
export async function saveStatsAction(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = statsSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.map(String).join(".");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
  }

  // Drop empty optional parts so the stored JSON stays clean.
  const stats = parsed.data.stats.map(({ label, value, text, prefix, suffix }) => ({
    label,
    value,
    ...(text ? { text } : {}),
    ...(prefix ? { prefix } : {}),
    ...(suffix ? { suffix } : {}),
  }));

  const [existing] = await db.select({ id: siteSettings.id }).from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
  if (existing) await db.update(siteSettings).set({ stats }).where(eq(siteSettings.id, 1));
  else await db.insert(siteSettings).values({ id: 1, stats });

  revalidatePublic();
  return { ok: true, data: undefined, message: stats.length ? "Stats saved — the home page is updating" : "Stats removed — the section is hidden" };
}
