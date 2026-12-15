import type { Metadata } from "next";

import { GalleryBrowser } from "@/components/sections/gallery-browser";
import { EmptyState, PageHeader } from "@/components/sections/page-header";
import { getGallery } from "@/db/queries/content";
import { sectionRobots } from "@/db/queries/sections";

export const revalidate = 3600;
const metadata: Metadata = { title: "Gallery", alternates: { canonical: "/gallery" }, description: "Moments from events, builds and behind-the-scenes." };
export const generateMetadata = async (): Promise<Metadata> => ({ ...metadata, robots: await sectionRobots("/gallery") });

export default async function GalleryPage() {
  const { albums, photos } = await getGallery();
  return (
    <>
      <PageHeader eyebrow="behind the scenes" title="Gallery" description="Events, sketchbooks and late-night builds. Click any photo to open it full screen." />
      <section className="container-page py-16">
        {photos.length === 0 ? (
          <EmptyState title="no photos yet" message="Albums will appear here." />
        ) : (
          <GalleryBrowser
            albums={albums.map(({ id, title, description }) => ({ id, title, description }))}
            photos={photos.map((m) => ({ id: m.id, src: m.url, alt: m.altText, width: m.width, height: m.height, caption: m.caption, albumId: m.entityId ?? "" }))}
          />
        )}
      </section>
    </>
  );
}
