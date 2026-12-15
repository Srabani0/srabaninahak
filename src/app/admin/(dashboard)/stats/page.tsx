import { eq } from "drizzle-orm";
import type { Metadata } from "next";

import { StatsForm } from "@/components/admin/stats-form";
import { db } from "@/db/client";
import { siteSettings } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Home stats" };

export default async function StatsPage() {
  await requireAdmin();
  const [row] = await db
    .select({ stats: siteSettings.stats, updatedAt: siteSettings.updatedAt })
    .from(siteSettings)
    .where(eq(siteSettings.id, 1))
    .limit(1);

  return (
    <StatsForm
      initial={(row?.stats ?? []).map((s) => ({ label: s.label, value: s.value, text: s.text ?? "", prefix: s.prefix ?? "", suffix: s.suffix ?? "" }))}
      updatedAt={row?.updatedAt.toISOString() ?? null}
    />
  );
}
