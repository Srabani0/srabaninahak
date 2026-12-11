import { draftMode } from "next/headers";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PreviewBanner } from "@/components/layout/preview-banner";

import { Counter } from "@/components/animations/counter";
import { ParallaxImage } from "@/components/animations/parallax-image";
import { Reveal } from "@/components/animations/reveal";
import { SketchToSolid } from "@/components/animations/sketch-to-solid";
import { SplitText } from "@/components/animations/split-text";
import { SocialIcon } from "@/components/layout/social-icon";
import { toGalleryItems } from "@/components/content/gallery-items";
import { MediaGallery } from "@/components/content/media-gallery";
import { RichText } from "@/components/content/rich-text";
import { AchievementBadges } from "@/components/sections/badges";
import { BackLink } from "@/components/ui/back-link";
import { buttonVariants } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { getProjectBySlug, getProjects } from "@/db/queries/content";
import { formatMonthYear } from "@/lib/utils";

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getProjects()).map((p) => ({ slug: p.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const data = await getProjectBySlug((await params).slug, (await draftMode()).isEnabled);
  if (!data) return { title: "Project not found" };
  return { title: data.project.title, description: data.project.summary, alternates: { canonical: `/projects/${data.project.slug}` }, openGraph: { title: data.project.title, description: data.project.summary } };
}

export default async function ProjectPage({ params }: Params) {
  const slug = (await params).slug;
  const preview = (await draftMode()).isEnabled;
  const data = await getProjectBySlug(slug, preview);
  if (!data) notFound();
  const { project: p, skills, media, achievements, prev, next } = data;

  const timeline = [formatMonthYear(p.startDate), p.endDate ? formatMonthYear(p.endDate) : p.startDate ? "Present" : ""].filter(Boolean).join(" – ");
  const overview = [
    { label: "Role", value: p.role },
    { label: "Timeline", value: timeline },
    { label: "Team", value: p.team },
    { label: "Category", value: p.category },
  ].filter((o): o is { label: string; value: string } => Boolean(o.value));

  const story = [
    { key: "problem", title: "Problem", note: "what was broken?", content: p.problem },
    { key: "process", title: "Process", note: "sketches & wireframes", content: p.process },
    { key: "build", title: "Build", note: "pencil → ink", content: p.build },
    { key: "testing", title: "Testing & QA", note: "trust, but verify", content: p.testing },
    { key: "results", title: "Results", note: "did it work?", content: p.results },
  ].filter((s) => s.content?.content?.length);

  return (
    <article>
      <PreviewBanner path={`/projects/${slug}`} isDraft={data.project.status !== "published"} />
      <header className="bg-dots dark:bg-blueprint border-b border-line">
        <div className="container-page pb-12 pt-12 sm:pt-16">
          <BackLink href="/projects" label="All projects" />
          <p className="mt-8 font-hand text-2xl text-accent-ink">case study</p>
          <SplitText as="h1" immediate text={p.title} className="block max-w-5xl text-display-lg font-bold" />
          <Reveal immediate delay={0.3} as="p" className="mt-5 max-w-2xl text-xl text-muted">
            {p.summary}
          </Reveal>
          <Reveal immediate delay={0.45} className="mt-8 flex flex-wrap gap-3">
            {p.liveUrl && (
              <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants()} data-cursor="Open">
                Live site <ExternalLink aria-hidden />
              </a>
            )}
            {p.repoUrl && (
              <a href={p.repoUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
                <SocialIcon platform="github" className="size-4" /> Source
              </a>
            )}
          </Reveal>
        </div>
      </header>

      {p.coverImageUrl && (
        <div className="container-page -mt-px pt-12">
          <SketchToSolid note="cover — first sketch" variant="image">
            <ParallaxImage src={p.coverImageUrl} alt={p.coverImageAlt ?? `${p.title} cover`} priority className="aspect-[16/9] rounded-[2rem] border-2 border-fg" sizes="(min-width: 1320px) 1220px, 100vw" />
          </SketchToSolid>
        </div>
      )}

      {/* Overview */}
      <section className="container-page grid gap-12 py-20 lg:grid-cols-[1fr_2fr]" aria-label="Overview">
        <Reveal>
          <dl className="grid grid-cols-2 gap-6 rounded-3xl border-2 border-fg bg-surface p-7 shadow-ink-sm lg:grid-cols-1">
            {overview.map((o) => (
              <div key={o.label}>
                <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">{o.label}</dt>
                <dd className="mt-1 font-semibold">{o.value}</dd>
              </div>
            ))}
            {p.techStack.length > 0 && (
              <div className="col-span-2 lg:col-span-1">
                <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">Stack</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {p.techStack.map((t) => (
                    <Chip key={t}>{t}</Chip>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </Reveal>
        <Reveal delay={0.1}>
          <RichText content={p.content} className="text-xl" />
          {p.metrics.length > 0 && (
            <dl className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-3">
              {p.metrics.map((m) => (
                <div key={m.label} className="border-t-2 border-fg pt-4">
                  <dd className="font-display text-4xl font-bold sm:text-5xl">
                    <Counter value={m.value} prefix={m.prefix} suffix={m.suffix} />
                  </dd>
                  <dt className="mt-1 text-sm text-muted">{m.label}</dt>
                </div>
              ))}
            </dl>
          )}
        </Reveal>
      </section>

      {/* Problem → Process → Build → Testing → Results */}
      {story.length > 0 && (
        <section className="border-t border-line" aria-label="Case study">
          <ol className="container-page">
            {story.map((s, i) => (
              <li key={s.key} className="grid gap-6 border-b border-line py-16 lg:grid-cols-[1fr_2fr] lg:gap-12">
                <Reveal className="lg:sticky lg:top-28 lg:self-start">
                  <p className="font-mono text-xs text-muted">
                    {String(i + 1).padStart(2, "0")} / {String(story.length).padStart(2, "0")}
                  </p>
                  <h2 className="mt-2 text-4xl font-bold">{s.title}</h2>
                  <p className="mt-1 font-hand text-2xl text-accent-ink">{s.note}</p>
                </Reveal>
                <Reveal delay={0.08}>
                  <RichText content={s.content} />
                </Reveal>
              </li>
            ))}
          </ol>
        </section>
      )}

      {media.length > 0 && (
        <section className="container-page py-20" aria-labelledby="gallery-heading">
          <h2 id="gallery-heading" className="text-4xl font-bold">
            Gallery
          </h2>
          <MediaGallery items={toGalleryItems(media)} className="mt-10" />
        </section>
      )}

      {(skills.length > 0 || achievements.length > 0) && (
        <section className="container-page grid gap-10 py-12 md:grid-cols-2">
          {skills.length > 0 && (
            <div>
              <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted">Skills used</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {skills.map((sk) => (
                  <li key={sk.id}>
                    <Link href={`/skills?skill=${encodeURIComponent(sk.name)}`} className="inline-flex rounded-full border-2 border-line px-3 py-1.5 text-sm font-medium hover:border-fg">
                      {sk.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {achievements.length > 0 && (
            <div>
              <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted">Recognition</h2>
              <ul className="mt-4 space-y-3">
                {achievements.map((a) => (
                  <li key={a.slug}>
                    <Link href={`/achievements/${a.slug}`} className="group flex flex-wrap items-center gap-3 font-semibold hover:text-accent-ink">
                      {a.title} <AchievementBadges outcome={a.outcome} level={a.level} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Next / previous */}
      {prev && next && (
        <nav aria-label="More projects" className="container-page mt-12 grid gap-6 sm:grid-cols-2">
          <Link href={`/projects/${prev.slug}`} data-cursor="Open" className="group rounded-3xl border-2 border-fg p-7 transition-colors hover:bg-fg hover:text-bg">
            <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] opacity-70">
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" aria-hidden /> Previous
            </span>
            <span className="mt-3 block font-display text-2xl font-bold">{prev.title}</span>
          </Link>
          <Link href={`/projects/${next.slug}`} data-cursor="Open" className="group rounded-3xl border-2 border-fg p-7 text-right transition-colors hover:bg-fg hover:text-bg">
            <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] opacity-70">
              Next <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </span>
            <span className="mt-3 block font-display text-2xl font-bold">{next.title}</span>
          </Link>
        </nav>
      )}
    </article>
  );
}
