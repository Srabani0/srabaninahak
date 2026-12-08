import { desc, isNull } from "drizzle-orm";
import type { Metadata } from "next";

import { MediaLibrary } from "@/components/admin/media-library";
import { db } from "@/db/client";
import { media } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/server";
import { cloudinaryEnv } from "@/lib/cloudinary/server";

export const metadata: Metadata = { title: "Media library" };

export default async function MediaPage() {
  await requireAdmin();
  const items = await db.select().from(media).where(isNull(media.entityType)).orderBy(desc(media.createdAt)).limit(500);
  return <MediaLibrary initial={items} uploadsEnabled={cloudinaryEnv() !== null} />;
}
