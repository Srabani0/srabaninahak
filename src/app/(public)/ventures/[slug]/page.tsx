import { draftMode } from "next/headers";
import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PreviewBanner } from "@/components/layout/preview-banner";

import { Counter } from "@/components/animations/counter";
import { ParallaxImage } from "@/components/animations/parallax-image";
import { Reveal } from "@/components/animations/reveal";
import { SplitText } from "@/components/animations/split-text";
import { toGalleryItems } from "@/components/content/gallery-items";
import { MediaGallery } from "@/components/content/media-gallery";
import { RichText } from "@/components/content/rich-text";
import { StageTracker } from "@/components/sections/badges";
import { Milestones } from "@/components/sections/milestones";
import { BackLink } from "@/components/ui/back-link";
import { buttonVariants } from "@/components/ui/button";
import { getVentureBySlug, getVentures } from "@/db/queries/content";

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getVentures()).map((v) => ({ slug: v.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const data = await getVentureBySlug((await params).slug, (await draftMode()).isEnabled);
  return data ? { title: data.venture.name, description: data.venture.tagline, alternates: { canonical: `/ventures/${data.venture.slug}` } } : { title: "Venture not found" };
}

export default async function VenturePage({ params }: Params) {
  const slug = (await params).slug;
  const preview = (await draftMode()).isEnabled;
  const data = await getVentureBySlug(slug, preview);
  if (!data) notFound();
  const { venture: v, media } = data;

  const blocks = [
    { label: "Vision", text: v.vision },
    { label: "Problem", text: v.problem },
    { label: "Solution", text: v.solution },
  ].filter((b) => b.text);

  return (
    <article>
      <PreviewBanner path={`/ventures/${slug}`} isDraft={data.venture.status !== "published"} />
      <header className="bg-dots dark:bg-blueprint border-b border-line">
        <div className="container-page pb-14 pt-12 sm:pt-16">
          <BackLink href="/ventures" label="All ventures" />
          <p className="mt-8 font-hand text-2xl text-accent-ink">venture</p>
          <SplitText as="h1" immediate text={v.name} className="block max-w-5xl text-display-lg font-bold" />
          <Reveal immediate delay={0.3} as="p" className="mt-5 max-w-2xl text-xl text-muted">
            {v.tagline}
          </Reveal>
          <Reveal immediate delay={0.45} className="mt-10 max-w-xl">
            <StageTracker stage={v.stage} />
          </Reveal>
          {v.links.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-3">
              {v.links.map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}>
                  {l.label} <ExternalLink aria-hidden />
                </a>
              ))}
            </div>
          )}
        </div>
      </header>

      {v.coverImageUrl && (
        <div className="container-page pt-12">
          <ParallaxImage src={v.coverImageUrl} alt={v.coverImageAlt ?? v.name} priority className="aspect-[16/8] rounded-[2rem] border-2 border-fg" sizes="(min-width: 1320px) 1220px, 100vw" />
        </div>
      )}

      <section className="container-page grid gap-8 py-20 md:grid-cols-3">
        {blocks.map((b, i) => (
          <Reveal key={b.label} delay={i * 0.08} className="rounded-3xl border-2 border-fg bg-surface p-7 shadow-ink-sm">
            <h2 className="font-hand text-3xl text-accent-ink">{b.label.toLowerCase()}</h2>
            <p className="mt-3 text-lg">{b.text}</p>
          </Reveal>
        ))}
      </section>

      {v.metrics.length > 0 && (
        <section className="container-page pb-16" aria-labelledby="numbers">
          <h2 id="numbers" className="text-3xl font-bold">
            In numbers
          </h2>
          <dl className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">
            {v.metrics.map((m) => (
              <div key={m.label} className="flex flex-col-reverse justify-end border-t-2 border-fg pt-4">
                <dt className="mt-1 text-sm text-muted">{m.label}</dt>
                <dd className="font-display text-4xl font-bold">
                  <Counter value={m.value} prefix={m.prefix} suffix={m.suffix} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="container-page grid gap-14 pb-16 lg:grid-cols-[1.3fr_1fr]">
        <Reveal>
          <RichText content={v.content} />
        </Reveal>
        {v.milestones.length > 0 && (
          <div>
            <h2 className="mb-8 text-3xl font-bold">Milestones</h2>
            <Milestones items={v.milestones} />
          </div>
        )}
      </section>

      {media.length > 0 && (
        <section className="container-page py-12" aria-labelledby="photos">
          <h2 id="photos" className="text-4xl font-bold">
            Photos
          </h2>
          <MediaGallery items={toGalleryItems(media)} className="mt-10" />
        </section>
      )}
    </article>
  );
}
