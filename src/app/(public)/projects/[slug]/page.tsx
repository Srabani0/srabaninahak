import { draftMode } from "next/headers";
import { ArrowLeft, ArrowRight, Download, ExternalLink, KeyRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PreviewBanner } from "@/components/layout/preview-banner";

import { Counter } from "@/components/animations/counter";
import { Reveal } from "@/components/animations/reveal";
import { SplitText } from "@/components/animations/split-text";
import { SocialIcon } from "@/components/layout/social-icon";
import { toGalleryItems } from "@/components/content/gallery-items";
import { MediaGallery } from "@/components/content/media-gallery";
import { RichText } from "@/components/content/rich-text";
import { AchievementBadges } from "@/components/sections/badges";
import { projectYear } from "@/components/sections/project-card";
import { BackLink } from "@/components/ui/back-link";
import { buttonVariants } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { SmartImage } from "@/components/ui/smart-image";
import type { Project } from "@/db/schema";
import { getProjectBySlug, getProjects } from "@/db/queries/content";
import { formatMonthYear } from "@/lib/utils";
import { PROCESS_STAGE_LABELS, type RichTextDoc } from "@/types/content";

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getProjects()).map((p) => ({ slug: p.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const data = await getProjectBySlug((await params).slug, (await draftMode()).isEnabled);
  if (!data) return { title: "Project not found" };
  const { title, summary, seoDescription, slug } = data.project;
  const description = seoDescription || summary;
  return { title, description, alternates: { canonical: `/projects/${slug}` }, openGraph: { title, description, url: `/projects/${slug}` } };
}

const filled = (doc: RichTextDoc | null): doc is RichTextDoc => Boolean(doc?.content?.length);

/** Every block is optional: anything not filled in the admin is simply left out. */
export default async function ProjectPage({ params }: Params) {
  const slug = (await params).slug;
  const preview = (await draftMode()).isEnabled;
  const data = await getProjectBySlug(slug, preview);
  if (!data) notFound();
  const { project: p, skills, media, achievements, prev, next } = data;

  const dates = p.startDate ? [formatMonthYear(p.startDate), p.endDate ? formatMonthYear(p.endDate) : "Present"].join(" – ") : projectYear(p);
  const meta = [
    { label: "Role", value: p.role },
    { label: "Team", value: p.team },
    { label: p.startDate ? "Timeline" : "Year", value: dates },
    { label: "Duration", value: p.duration },
    { label: "Client", value: p.clientContext },
    { label: "Type", value: p.category },
  ].filter((o): o is { label: string; value: string } => Boolean(o.value));

  const hasQa = filled(p.testing) || p.qaScope.length > 0 || p.testSamples.length > 0 || p.bugSeverity.length > 0 || p.testCases !== null || p.bugsFound !== null;
  const hasDesign = p.designNotes.length > 0 || p.designColors.length > 0 || p.designFonts.length > 0;
  const hasLinks = Boolean(p.liveUrl || (p.repoUrl && !p.repoPrivate) || p.demoUrl || p.links.length);
  const hasOutcomes = p.metrics.length > 0 || filled(p.results);

  return (
    <article>
      <PreviewBanner path={`/projects/${slug}`} isDraft={data.project.status !== "published"} />
      <header className="bg-dots dark:bg-blueprint border-b border-line">
        <div className="container-page pb-12 pt-10 sm:pt-14">
          <BackLink href="/projects" label="All projects" />
          <p className="mt-6 font-hand text-2xl text-accent-ink">case study</p>
          <SplitText as="h1" immediate text={p.title} className="block max-w-5xl text-display-lg font-bold" />
          {p.coverImageUrl && (
            <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-3xl border-2 border-fg bg-surface shadow-ink">
              <SmartImage src={p.coverImageUrl} alt={p.coverImageAlt || `${p.title} screenshot`} fill priority sizes="(min-width: 1320px) 1220px, 100vw" className="object-cover object-left-top" />
            </div>
          )}
          {p.summary && <p className="mt-10 max-w-3xl text-xl sm:text-2xl">{p.summary}</p>}
          {hasLinks && (
            <div className="mt-7">
              <ProjectLinks project={p} />
            </div>
          )}
          <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 border-t-2 border-fg pt-7 md:grid-cols-4">
            {meta.map((o) => (
              <div key={o.label}>
                <dt className="font-mono text-xs uppercase tracking-[0.14em] text-muted">{o.label}</dt>
                <dd className="mt-1 font-semibold">{o.value}</dd>
              </div>
            ))}
            {p.techStack.length > 0 && (
              <div className="col-span-full">
                <dt className="font-mono text-xs uppercase tracking-[0.14em] text-muted">Stack</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {p.techStack.map((t) => (
                    <Chip key={t}>{t}</Chip>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </header>

      {p.demoUrl || p.demoEmail ? (
        <Block title="Try it">
          <div className="rounded-3xl border-2 border-dashed border-fg/50 p-6">
            <p className="flex items-center gap-2 font-semibold">
              <KeyRound className="size-4" aria-hidden /> Demo account
            </p>
            <dl className="mt-3 grid gap-2 font-mono text-sm sm:grid-cols-2">
              {p.demoEmail && (
                <div>
                  <dt className="text-muted">Email</dt>
                  <dd className="break-all">{p.demoEmail}</dd>
                </div>
              )}
              {p.demoPassword && (
                <div>
                  <dt className="text-muted">Password</dt>
                  <dd className="break-all">{p.demoPassword}</dd>
                </div>
              )}
            </dl>
          </div>
        </Block>
      ) : null}

      {filled(p.content) && (
        <Block title="Overview">
          <RichText content={p.content} className="text-lg" />
        </Block>
      )}
      {filled(p.problem) && (
        <Block title="Problem">
          <RichText content={p.problem} className="text-lg" />
        </Block>
      )}
      {filled(p.solution) && (
        <Block title="Solution">
          <RichText content={p.solution} className="text-lg" />
        </Block>
      )}
      {p.features.length > 0 && (
        <Block title="Features">
          <BulletList items={p.features} columns />
        </Block>
      )}

      {(filled(p.process) || p.processStages.length > 0) && (
        <Block title="Process" note="sketch → build">
          {filled(p.process) && <RichText content={p.process} />}
          {p.processStages.length > 0 && (
            <ol className="mt-6 grid gap-8 sm:grid-cols-2">
              {p.processStages.map((st, i) => (
                <li key={i}>
                  {st.image?.url && (
                    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border-2 border-fg bg-surface">
                      <SmartImage src={st.image.url} alt={st.image.alt || `${PROCESS_STAGE_LABELS[st.stage]} of ${p.title}`} fill sizes="(min-width: 1024px) 35vw, (min-width: 640px) 50vw, 100vw" className="object-contain" />
                    </div>
                  )}
                  <h3 className="mt-3 text-lg font-bold">{st.title || PROCESS_STAGE_LABELS[st.stage]}</h3>
                  {st.description && <p className="mt-1 text-muted">{st.description}</p>}
                </li>
              ))}
            </ol>
          )}
        </Block>
      )}
      {filled(p.build) && (
        <Block title="Build">
          <RichText content={p.build} />
        </Block>
      )}

      {hasDesign && (
        <Block title="Design" note="what the eye meets">
          {p.designNotes.length > 0 && <BulletList items={p.designNotes} />}
          {p.designColors.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-4" aria-label="Colours">
              {p.designColors.map((c) => (
                <li key={c.hex + c.name} className="flex items-center gap-3">
                  <span className="size-10 rounded-full border-2 border-fg" style={{ background: c.hex }} aria-hidden />
                  <span>
                    <span className="block text-sm font-semibold">{c.name}</span>
                    <span className="block font-mono text-xs text-muted">{c.hex}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {p.designFonts.length > 0 && <p className="mt-6 text-muted">Typefaces: {p.designFonts.join(", ")}</p>}
        </Block>
      )}

      {media.length > 0 && (
        <section className="container-page py-14" aria-labelledby="gallery-heading">
          <h2 id="gallery-heading" className="text-3xl font-bold sm:text-4xl">
            Gallery
          </h2>
          <MediaGallery items={toGalleryItems(media)} className="mt-8" />
        </section>
      )}

      {hasQa && (
        <Block title="Testing & QA">
          {filled(p.testing) && <RichText content={p.testing} />}
          {(p.testCases !== null || p.bugsFound !== null) && (
            <dl className="mt-6 flex flex-wrap gap-10">
              {p.testCases !== null && <Figure label="Test cases" value={p.testCases} />}
              {p.bugsFound !== null && <Figure label="Bugs found" value={p.bugsFound} />}
            </dl>
          )}
          {p.qaScope.length > 0 && (
            <>
              <h3 className="mt-8 text-xl font-bold">Scope</h3>
              <BulletList items={p.qaScope} />
            </>
          )}
          {p.testSamples.length > 0 && (
            <>
              <h3 className="mt-8 text-xl font-bold">Sample test cases</h3>
              <div className="mt-4 overflow-x-auto rounded-2xl border-2 border-fg" tabIndex={0} role="region" aria-label="Sample test cases">
                <table className="w-full min-w-[40rem] text-left text-sm">
                  <thead className="bg-fg text-bg">
                    <tr>
                      {["Area", "Test case", "Expected", "Result"].map((th) => (
                        <th key={th} scope="col" className="px-4 py-3">
                          {th}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {p.testSamples.map((t, i) => (
                      <tr key={i} className="border-t border-line align-top">
                        <td className="px-4 py-3 font-semibold">{t.area}</td>
                        <td className="px-4 py-3">{t.testCase}</td>
                        <td className="px-4 py-3">{t.expected}</td>
                        <td className="px-4 py-3 capitalize">{t.result}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {p.bugSeverity.length > 0 && (
            <>
              <h3 className="mt-8 text-xl font-bold">Bugs by severity</h3>
              <dl className="mt-4 flex flex-wrap gap-10">
                {p.bugSeverity.map((b) => (
                  <Figure key={b.severity} label={b.severity} value={b.count} />
                ))}
              </dl>
            </>
          )}
          {p.srsUrl && (
            <a href={p.srsUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", size: "sm", className: "mt-8" })}>
              <Download aria-hidden /> SRS document
            </a>
          )}
        </Block>
      )}

      {p.challenges.length > 0 && (
        <Block title="Challenges" note="the tricky bits">
          <ol className="space-y-6">
            {p.challenges.map((c) => (
              <li key={c} className="max-w-[75ch] border-l-4 border-accent pl-5 text-lg">
                {c}
              </li>
            ))}
          </ol>
        </Block>
      )}

      {hasOutcomes && (
        <Block title="Outcomes">
          {p.metrics.length > 0 && (
            <dl className="mb-8 grid grid-cols-2 gap-6 sm:grid-cols-3">
              {p.metrics.map((mt) => (
                <div key={mt.label} className="flex flex-col-reverse justify-end border-t-2 border-fg pt-4">
                  <dt className="mt-1 text-sm text-muted">{mt.label}</dt>
                  <dd className="font-display text-4xl font-bold">
                    <Counter value={mt.value} prefix={mt.prefix} suffix={mt.suffix} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {filled(p.results) && <RichText content={p.results} />}
        </Block>
      )}
      {filled(p.learnings) && (
        <Block title="What I learned">
          <RichText content={p.learnings} />
        </Block>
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

      {hasLinks && (
        <section className="container-page py-12" aria-labelledby="links-heading">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-[2rem] border-2 border-fg bg-surface p-7 shadow-ink-sm sm:p-10">
            <h2 id="links-heading" className="mr-auto text-3xl font-bold">
              See it for yourself
            </h2>
            <ProjectLinks project={p} />
          </div>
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

/** Live / demo / source buttons. Source is hidden for private repositories, where it would be a 404. */
function ProjectLinks({ project: p }: { project: Project }) {
  return (
    <div className="flex flex-wrap gap-3">
      {p.liveUrl && (
        <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants()} data-cursor="Open">
          Live site <ExternalLink aria-hidden />
        </a>
      )}
      {p.demoUrl && (
        <a href={p.demoUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
          Demo <ExternalLink aria-hidden />
        </a>
      )}
      {p.repoUrl && !p.repoPrivate && (
        <a href={p.repoUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
          <SocialIcon platform="github" className="size-4" /> Source
        </a>
      )}
      {p.links.map((l) => (
        <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
          {l.label} <ExternalLink aria-hidden />
        </a>
      ))}
    </div>
  );
}

/** Heading on the left, content on the right (stacked on small screens). */
function Block({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="container-page grid gap-5 border-b border-line py-14 lg:grid-cols-[1fr_2.4fr] lg:gap-12" aria-label={title}>
      <div>
        <h2 className="text-3xl font-bold sm:text-4xl">{title}</h2>
        {note && <p className="mt-1 font-hand text-2xl text-accent-ink">{note}</p>}
      </div>
      <Reveal>{children}</Reveal>
    </section>
  );
}

function BulletList({ items, columns }: { items: string[]; columns?: boolean }) {
  return (
    <ul className={columns ? "grid gap-x-10 gap-y-4 md:grid-cols-2" : "mt-4 max-w-[75ch] space-y-3"}>
      {items.map((f) => (
        <li key={f} className="flex gap-3">
          <span aria-hidden className="mt-2.5 size-2 shrink-0 rotate-45 bg-accent" />
          <span>{f}</span>
        </li>
      ))}
    </ul>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm capitalize text-muted">{label}</dt>
      <dd className="font-display text-4xl font-bold">
        <Counter value={value} />
      </dd>
    </div>
  );
}
