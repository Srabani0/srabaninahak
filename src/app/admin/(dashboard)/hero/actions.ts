"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db/client";
import { siteSettings } from "@/db/schema";
import type { ActionResult } from "@/lib/admin/actions";
import { revalidatePublic } from "@/lib/admin/server";
import { requireAdmin } from "@/lib/auth/server";
import { HERO_PHOTO_POSITIONS } from "@/types/content";

const SAFE_URL = /^(https?:\/\/|\/)\S*$/i;

const heroPhotoSchema = z
  .object({
    url: z.string().trim().max(2000),
    publicId: z.string().max(300).nullable(),
    alt: z.string().trim().max(300),
    position: z.enum(HERO_PHOTO_POSITIONS),
  })
  .superRefine((v, ctx) => {
    if (v.url && !SAFE_URL.test(v.url)) ctx.addIssue({ code: "custom", path: ["url"], message: "Use an uploaded image or a full https:// URL" });
    if (v.url && !v.alt) ctx.addIssue({ code: "custom", path: ["alt"], message: "Describe the photo for screen readers (e.g. “Srabani smiling at her desk”)" });
  });

export type HeroPhotoInput = z.input<typeof heroPhotoSchema>;

/** Saves (or clears, when url is empty) the home-page hero photo. */
export async function saveHeroPhotoAction(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = heroPhotoSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
  }

  const { url, publicId, alt, position } = parsed.data;
  const row = {
    heroPhotoUrl: url || null,
    heroPhotoPublicId: url ? publicId : null,
    heroPhotoAlt: url ? alt : null,
    heroPhotoPosition: position,
  };

  const [existing] = await db.select({ id: siteSettings.id }).from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
  if (existing) await db.update(siteSettings).set(row).where(eq(siteSettings.id, 1));
  else await db.insert(siteSettings).values({ ...row, id: 1 });

  revalidatePublic();
  return { ok: true, data: undefined, message: url ? "Hero photo saved — the home page is updating" : "Hero photo removed" };
}
