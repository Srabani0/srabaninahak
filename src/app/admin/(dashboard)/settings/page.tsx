import { eq } from "drizzle-orm";
import type { Metadata } from "next";

import { SettingsForm } from "@/components/admin/settings-form";
import { db } from "@/db/client";
import { siteSettings } from "@/db/schema";
import { rowToValues } from "@/lib/admin/fields";
import { SETTINGS_SECTIONS } from "@/lib/admin/settings-config";
import { requireAdmin } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireAdmin();
  const [row] = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
  const values = rowToValues(SETTINGS_SECTIONS, (row as Record<string, unknown> | undefined) ?? null);
  return <SettingsForm initial={values} updatedAt={row?.updatedAt.toISOString() ?? null} />;
}
