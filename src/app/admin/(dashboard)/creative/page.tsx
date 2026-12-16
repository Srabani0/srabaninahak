import { asc, eq } from "drizzle-orm";
import { ExternalLink, EyeOff } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CreativeIntroForm } from "@/components/admin/creative-intro-form";
import { MediaManager } from "@/components/admin/media-manager";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/db/client";
import { media, siteSettings } from "@/db/schema";
import { rowToValues } from "@/lib/admin/fields";
import { CREATIVE_SECTIONS } from "@/lib/admin/settings-config";
import { requireAdmin } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Creative" };

/** There is one Creative page, so its pieces share one fixed id. */
const CREATIVE_ID = "00000000-0000-4000-8000-000000000001";

export default async function CreativeAdminPage() {
  await requireAdmin();
  const [pieces, [row]] = await Promise.all([
    db.select().from(media).where(eq(media.entityType, "creative")).orderBy(asc(media.sortOrder), asc(media.createdAt)),
    db.select({ creative: siteSettings.creative }).from(siteSettings).where(eq(siteSettings.id, 1)).limit(1),
  ]);

  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-hand text-2xl text-accent-ink">beyond code</p>
          <h1 className="text-3xl font-bold sm:text-4xl">Creative</h1>
          <p className="mt-1 text-sm text-muted">Posters, social posts and visual experiments on /creative.</p>
        </div>
        {pieces.length > 0 ? (
          <Link href="/creative" target="_blank" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <ExternalLink aria-hidden /> View on site
          </Link>
        ) : (
          <p className="inline-flex items-center gap-2 rounded-full border-2 border-dashed border-line px-4 py-2 text-sm text-muted">
            <EyeOff className="size-4" aria-hidden /> Hidden until you add a piece
          </p>
        )}
      </div>
      <div className="mt-8 space-y-10">
        <MediaManager entityType="creative" entityId={CREATIVE_ID} title="Creative pieces" folder="creative" initial={pieces} />
        <CreativeIntroForm initial={rowToValues(CREATIVE_SECTIONS, row ?? null)} />
      </div>
    </div>
  );
}
