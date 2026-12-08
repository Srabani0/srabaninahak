import { eq } from "drizzle-orm";
import type { Metadata } from "next";

import { HeroPhotoForm } from "@/components/admin/hero-photo-form";
import { db } from "@/db/client";
import { siteSettings } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Hero photo" };

export default async function HeroPhotoPage() {
  await requireAdmin();
  const [row] = await db
    .select({
      ownerName: siteSettings.ownerName,
      location: siteSettings.location,
      heroPhotoUrl: siteSettings.heroPhotoUrl,
      heroPhotoPublicId: siteSettings.heroPhotoPublicId,
      heroPhotoAlt: siteSettings.heroPhotoAlt,
      heroPhotoPosition: siteSettings.heroPhotoPosition,
      photoUrl: siteSettings.photoUrl,
      photoAlt: siteSettings.photoAlt,
      updatedAt: siteSettings.updatedAt,
    })
    .from(siteSettings)
    .where(eq(siteSettings.id, 1))
    .limit(1);

  return (
    <HeroPhotoForm
      initial={{
        url: row?.heroPhotoUrl ?? "",
        publicId: row?.heroPhotoPublicId ?? null,
        alt: row?.heroPhotoAlt ?? "",
        position: row?.heroPhotoPosition ?? "center",
      }}
      fallback={row?.photoUrl ? { url: row.photoUrl, alt: row.photoAlt ?? "" } : null}
      ownerName={row?.ownerName ?? "Srabani"}
      caption={row?.location || "hello there"}
      updatedAt={row?.updatedAt.toISOString() ?? null}
    />
  );
}
