import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Counter } from "@/components/animations/counter";
import { SketchUnderline } from "@/components/animations/draw-svg";
import { Magnetic } from "@/components/animations/magnetic";
import { Reveal } from "@/components/animations/reveal";
import { SketchToSolid } from "@/components/animations/sketch-to-solid";
import { SocialIcon } from "@/components/layout/social-icon";
import { AchievementBadges, StageTracker } from "@/components/sections/badges";
import { PersonJsonLd } from "@/components/seo/json-ld";
import { Hero } from "@/components/sections/home/hero";
import { TestimonialsMarquee } from "@/components/sections/home/testimonials-marquee";
import { SectionHeading } from "@/components/sections/page-header";
import { ProjectCard } from "@/components/sections/project-card";
import { buttonVariants } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import { RecruiterSummary } from "@/components/sections/home/recruiter-summary";
import { getAchievements, getExperiences, getFeaturedProjects, getSkillsWithProjects, getTestimonials, getVentures } from "@/db/queries/content";
import { getSiteSettings } from "@/db/queries/settings";
import { isInProgress } from "@/lib/achievements";
import { statsGridClass } from "@/lib/stats";
import { cn, formatMonthYear, whatsappLink } from "@/lib/utils";
import { statDecimals } from "@/types/content";

export const revalidate = 3600;
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [settings, featured, achievements, ventures, testimonials, experiences, skills] = await Promise.all([
    getSiteSettings(),
    getFeaturedProjects(),
    getAchievements(),
    getVentures(),
    getTestimonials(),
    getExperiences(),
    getSkillsWithProjects(),
  ]);

  if (!settings) {
    return (
      <section className="container-page py-32">
        <p className="font-mono text-sm text-muted">No site settings found — run <code>npm run db:seed</code>.</p>
      </section>
    );
  }

  // Same order as everywhere else (wins first); open applications never count as a highlight.
  const highlights = achievements.filter((a) => !isInProgress(a)).slice(0, 4);
  const selected = featured.slice(0, 6);

  return (
    <>
      <PersonJsonLd settings={settings} experiences={experiences} skills={skills.map((sk) => sk.name)} />

      {/* Recruiter mode: calm one-page summary. CSS picks the variant before paint (no flash). */}
      <div className="recruiter-only">
        <RecruiterSummary settings={settings} experiences={experiences} projects={featured} achievements={achievements} skills={skills} />
      </div>

      <div className="explorer-only">
      <Hero settings={settings} />

      {/* Stats */}
      {settings.stats.length > 0 && (
        <section id="after-hero" aria-label="Quick stats" className="border-b border-line">
          <dl className={cn("container-page grid divide-line py-10", statsGridClass(settings.stats.length))}>
            {settings.stats.map((s, i) => (
              <Reveal key={`${i}-${s.label}`} delay={i * 0.08} className="min-w-0 px-2 py-4 md:px-8">
                <dt className="font-mono text-xs uppercase tracking-[0.14em] text-muted">{s.label}</dt>
                <dd className={cn("mt-2 font-display font-bold", s.text ? "text-3xl sm:text-4xl" : "text-5xl sm:text-6xl")}>
                  {s.text || <Counter value={s.value} prefix={s.prefix} suffix={s.suffix} decimals={statDecimals(s.value)} />}
                </dd>
              </Reveal>
            ))}
          </dl>
        </section>
      )}

      {/* Featured projects: equal cards, two per row; an odd last one spans the row. */}
      {selected.length > 0 && (
        <section className="container-page py-24 sm:py-32" aria-labelledby="work-heading">
          <SectionHeading eyebrow="selected work" title="Sketches that shipped">
            <Link href="/projects" className="group inline-flex items-center gap-2 font-medium">
              All projects <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </SectionHeading>
          <div className="mt-12 grid gap-8 md:grid-cols-2">
            {selected.map((p, i) => {
              const wide = selected.length % 2 === 1 && i === selected.length - 1;
              return (
                <SketchToSolid key={p.slug} className={cn(wide && "md:col-span-2")}>
                  <ProjectCard project={p} wide={wide} />
                </SketchToSolid>
              );
            })}
          </div>
        </section>
      )}

      {/* Achievement highlights */}
      {highlights.length > 0 && (
        <section className="border-y-2 border-fg bg-fg py-24 text-bg sm:py-32" aria-label="Achievement highlights">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-hand text-2xl text-accent">proud moments</p>
                <h2 className="text-display-md font-bold">Achievements</h2>
              </div>
              <Link href="/achievements" className="group inline-flex items-center gap-2 font-medium">
                See the constellation <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
            </div>
            <ol className="mt-14 divide-y divide-bg/15 border-y border-bg/15">
              {highlights.map((a, i) => (
                <Reveal as="li" key={a.slug} delay={i * 0.06}>
                  <Link href={`/achievements/${a.slug}`} data-cursor="View" className="group grid items-center gap-3 py-7 sm:grid-cols-[6rem_1fr_auto] sm:gap-8">
                    <span className="font-mono text-sm text-bg/80">{formatMonthYear(a.date)}</span>
                    <span>
                      <span className="block font-display text-2xl font-bold transition-colors group-hover:text-accent sm:text-3xl">{a.title}</span>
                      <span className="mt-1 block text-bg/80">{a.organizer}</span>
                    </span>
                    <AchievementBadges outcome={a.outcome} level={a.level} tone="dark" className="sm:justify-end" />
                  </Link>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Ventures teaser */}
      {ventures.length > 0 && (
        <section className="container-page py-24 sm:py-32" aria-labelledby="ventures-heading">
          <SectionHeading eyebrow="things I'm building" title="Ventures">
            <Link href="/ventures" className="group inline-flex items-center gap-2 font-medium">
              All ventures <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </SectionHeading>
          <div className="mt-14 grid gap-8 md:grid-cols-2">
            {ventures.slice(0, 2).map((v, i) => (
              <Reveal key={v.slug} delay={i * 0.1} className="h-full">
                <Link href={`/ventures/${v.slug}`} data-cursor="View" className="group flex h-full flex-col rounded-3xl border-2 border-fg bg-surface p-7 shadow-ink transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-ink-lg">
                  {v.coverImageUrl && (
                    <div className="relative mb-7 aspect-[16/9] overflow-hidden rounded-2xl border-2 border-fg">
                      <SmartImage src={v.coverImageUrl} alt={v.coverImageAlt || `${v.name} preview`} fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="text-3xl font-bold">{v.name}</h3>
                    <ArrowUpRight className="mt-2 size-6 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden />
                  </div>
                  <p className="mt-2 text-muted">{v.tagline}</p>
                  <div className="mt-auto pt-7">
                    <StageTracker stage={v.stage} />
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="py-16" aria-label="Testimonials">
          <div className="container-page mb-8">
            <p className="font-hand text-2xl text-accent-ink">kind words</p>
          </div>
          <TestimonialsMarquee items={testimonials} />
        </section>
      )}

      {/* CTA */}
      <section className="container-page pt-16 sm:pt-24" aria-labelledby="cta-heading">
        <div className="bg-dots relative overflow-hidden rounded-[2.5rem] border-2 border-fg bg-surface px-6 py-16 text-center shadow-ink-lg sm:px-12 sm:py-24">
          <p className="font-hand text-3xl text-accent-ink">your idea, my sketchbook</p>
          <h2 id="cta-heading" className="mx-auto mt-3 max-w-3xl text-display-lg font-bold">
            Let&apos;s build something{" "}
            <span className="relative inline-block">
              real
              <SketchUnderline className="-bottom-1 h-4" />
            </span>
            .
          </h2>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Magnetic>
              <Link href="/contact" data-cursor="Open" className={buttonVariants({ size: "lg" })}>
                Start a conversation <ArrowRight aria-hidden />
              </Link>
            </Magnetic>
            {settings.whatsappNumber && (
              <a href={whatsappLink(settings.whatsappNumber, settings.whatsappMessage)} target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: "lg", variant: "outline" })}>
                <SocialIcon platform="whatsapp" className="size-4" /> WhatsApp
              </a>
            )}
          </div>
        </div>
      </section>
      </div>
    </>
  );
}
