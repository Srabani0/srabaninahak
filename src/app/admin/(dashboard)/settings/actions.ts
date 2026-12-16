"use server";

import { eq } from "drizzle-orm";

import { db } from "@/db/client";
import { siteSettings } from "@/db/schema";
import type { ActionResult } from "@/lib/admin/actions";
import { buildSchema, flattenIssues, valuesToRow } from "@/lib/admin/fields";
import { revalidatePublic } from "@/lib/admin/server";
import { CREATIVE_SECTIONS, SETTINGS_SECTIONS } from "@/lib/admin/settings-config";
import { requireAdmin } from "@/lib/auth/server";

/** The intro block of the Creative page (Admin → Creative). */
export async function saveCreativeIntroAction(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = buildSchema(CREATIVE_SECTIONS).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: flattenIssues(parsed.error.issues) };
  const { row } = valuesToRow(CREATIVE_SECTIONS, parsed.data as Record<string, unknown>);
  await db.update(siteSettings).set(row).where(eq(siteSettings.id, 1));
  revalidatePublic();
  return { ok: true, data: undefined, message: "Intro saved" };
}

export async function saveSettingsAction(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = buildSchema(SETTINGS_SECTIONS).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: flattenIssues(parsed.error.issues) };

  const { row } = valuesToRow(SETTINGS_SECTIONS, parsed.data as Record<string, unknown>);

  const digits = String(row.whatsappNumber ?? "").replace(/\D/g, "");
  if (digits && (digits.length < 8 || digits.length > 15)) {
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: { whatsappNumber: "Use 8–15 digits including the country code" } };
  }
  row.whatsappNumber = digits;
  row.accentColor = String(row.accentColor).toUpperCase();
  // Optional text columns in settings are NOT NULL with "" defaults.
  for (const key of ["currentlyStatus", "heroTitle", "heroSubtitle", "aboutShort", "location", "availabilityNote", "whatsappMessage"]) {
    if (row[key] === null) row[key] = "";
  }

  const [existing] = await db.select({ id: siteSettings.id }).from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
  if (existing) await db.update(siteSettings).set(row).where(eq(siteSettings.id, 1));
  else await db.insert(siteSettings).values({ ...row, id: 1 });

  revalidatePublic();
  return { ok: true, data: undefined, message: "Settings saved — the site is updating" };
}
