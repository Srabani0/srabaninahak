import { draftMode } from "next/headers";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PreviewBanner } from "@/components/layout/preview-banner";

import { Reveal } from "@/components/animations/reveal";
import { SketchToSolid } from "@/components/animations/sketch-to-solid";
import { SplitText } from "@/components/animations/split-text";
import { ViewDocumentButton } from "@/components/content/document-viewer";
import { toGalleryItems } from "@/components/content/gallery-items";
import { MediaGallery } from "@/components/content/media-gallery";
import { RichText } from "@/components/content/rich-text";
import { AchievementBadges } from "@/components/sections/badges";
import { ProjectCard } from "@/components/sections/project-card";
import { BackLink } from "@/components/ui/back-link";
import { SmartImage } from "@/components/ui/smart-image";
import { getAchievementBySlug, getAchievements } from "@/db/queries/content";
import { OUTCOME_LABEL } from "@/lib/achievements";
import { formatDate } from "@/lib/utils";

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getAchievements()).map((a) => ({ slug: a.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const data = await getAchievementBySlug((await params).slug, (await draftMode()).isEnabled);
  return data ? { title: data.achievement.title, description: data.achievement.description, alternates: { canonical: `/achievements/${data.achievement.slug}` } } : { title: "Achievement not found" };
}

export default async function AchievementPage({ params }: Params) {
  const slug = (await params).slug;
  const preview = (await draftMode()).isEnabled;
  const data = await getAchievementBySlug(slug, preview);
  if (!data) notFound();
  const { achievement: a, media, projects } = data;

  const facts = [
    { label: "Date", value: formatDate(a.date) },
    { label: "Result", value: OUTCOME_LABEL[a.outcome] },
    { label: "Organizer", value: a.organizer },
    { label: "Category", value: a.category },
  ].filter((f): f is { label: string; value: string } => Boolean(f.value));

  return (
    <article>
      <PreviewBanner path={`/achievements/${slug}`} isDraft={data.achievement.status !== "published"} />
      <header className="bg-dots dark:bg-blueprint border-b border-line">
        <div className="container-page pb-14 pt-12 sm:pt-16">
          <BackLink href="/achievements" label="All achievements" />
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <AchievementBadges outcome={a.outcome} level={a.level} />
            <span className="font-hand text-2xl text-accent-ink">a star in the sky</span>
          </div>
          <SplitText as="h1" immediate text={a.title} className="mt-3 block max-w-5xl text-display-lg font-bold" />
          <Reveal immediate delay={0.3}>
            <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
              {facts.map((f) => (
                <div key={f.label}>
                  <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">{f.label}</dt>
                  <dd className="mt-1 font-semibold">{f.value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </header>

      <section className="container-page grid gap-14 py-20 lg:grid-cols-[1.3fr_1fr]">
        <Reveal>
          <p className="text-xl">{a.description}</p>
          <RichText content={a.content} className="mt-8" />
          {a.certificateUrl && (
            <div className="mt-10">
              <ViewDocumentButton doc={{ title: `${a.title} — certificate`, url: a.certificateUrl }} />
            </div>
          )}
        </Reveal>
        {a.coverImageUrl && (
          <SketchToSolid variant="image" note="the moment">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border-2 border-fg">
              <SmartImage src={a.coverImageUrl} alt={a.coverImageAlt ?? a.title} fill priority sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
            </div>
          </SketchToSolid>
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

      {projects.length > 0 && (
        <section className="container-page py-16" aria-labelledby="related">
          <h2 id="related" className="text-4xl font-bold">
            Related projects
          </h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <ProjectCard key={p.slug} project={{ ...p, category: "Project", techStack: [], startDate: null }} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
