import { draftMode } from "next/headers";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PreviewBanner } from "@/components/layout/preview-banner";

import { ParallaxImage } from "@/components/animations/parallax-image";
import { Reveal } from "@/components/animations/reveal";
import { SplitText } from "@/components/animations/split-text";
import { toGalleryItems } from "@/components/content/gallery-items";
import { MediaGallery } from "@/components/content/media-gallery";
import { RichText } from "@/components/content/rich-text";
import { BackLink } from "@/components/ui/back-link";
import { getEventBySlug, getEvents } from "@/db/queries/content";
import { formatEventDate } from "@/lib/utils";

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getEvents()).map((e) => ({ slug: e.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const data = await getEventBySlug((await params).slug, (await draftMode()).isEnabled);
  return data ? { title: data.event.name, description: data.event.description, alternates: { canonical: `/leadership/${data.event.slug}` } } : { title: "Event not found" };
}

export default async function EventPage({ params }: Params) {
  const slug = (await params).slug;
  const preview = (await draftMode()).isEnabled;
  const data = await getEventBySlug(slug, preview);
  if (!data) notFound();
  const { event: e, media } = data;

  return (
    <article>
      <PreviewBanner path={`/leadership/${slug}`} isDraft={data.event.status !== "published"} />
      <header className="bg-dots dark:bg-blueprint border-b border-line">
        <div className="container-page pb-14 pt-12 sm:pt-16">
          <BackLink href="/leadership" label="All leadership" />
          <p className="mt-8 font-hand text-2xl text-accent-ink">{e.role}</p>
          <SplitText as="h1" immediate text={e.name} className="block max-w-5xl text-display-lg font-bold" />
          <Reveal immediate delay={0.3}>
            <p className="mt-5 font-mono text-sm uppercase tracking-wider text-muted">
              {formatEventDate(e.date)}
              {e.location && ` · ${e.location}`}
            </p>
            <p className="mt-5 max-w-2xl text-xl text-muted">{e.description}</p>
          </Reveal>
        </div>
      </header>

      {e.coverImageUrl && (
        <div className="container-page pt-12">
          <ParallaxImage src={e.coverImageUrl} alt={e.coverImageAlt ?? e.name} priority className="aspect-[16/8] rounded-[2rem] border-2 border-fg" sizes="(min-width: 1320px) 1220px, 100vw" />
        </div>
      )}

      <section className="container-page max-w-3xl py-20">
        <Reveal>
          <RichText content={e.content} />
        </Reveal>
      </section>

      {media.length > 0 && (
        <section className="container-page pb-12" aria-labelledby="photos">
          <h2 id="photos" className="text-4xl font-bold">
            Photos
          </h2>
          <MediaGallery items={toGalleryItems(media)} className="mt-10" />
        </section>
      )}
    </article>
  );
}
