import type { Metadata } from "next";

import { Reveal } from "@/components/animations/reveal";
import { SketchToSolid } from "@/components/animations/sketch-to-solid";
import { RichText } from "@/components/content/rich-text";
import { StoryTimeline } from "@/components/sections/about/story-timeline";
import { PageHeader, SectionHeading } from "@/components/sections/page-header";
import { Chip } from "@/components/ui/chip";
import { SmartImage } from "@/components/ui/smart-image";
import { getSiteSettings } from "@/db/queries/settings";
import { cn, educationDates } from "@/lib/utils";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  return { title: "About", description: s?.aboutShort, alternates: { canonical: "/about" } };
}

const areaIcon: Record<string, string> = { design: "✎", frontend: "◐", backend: "⚙", qa: "✓" };
const noteTilt = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2"];

export default async function AboutPage() {
  const s = await getSiteSettings();
  if (!s) return null;
  const photo = s.photoUrl ?? s.heroPhotoUrl;
  const photoAlt = s.photoUrl ? s.photoAlt : s.heroPhotoAlt;

  return (
    <>
      <PageHeader eyebrow="the person behind the pixels" title={`About ${s.ownerName.split(" ")[0]}`} description={s.aboutShort} />

      <section className="container-page grid gap-14 py-24 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
        <Reveal>
          <div className="polaroid tape relative mx-auto max-w-sm -rotate-2">
            <div className="relative aspect-[4/5] overflow-hidden bg-paper">
              {photo && <SmartImage src={photo} alt={photoAlt ?? `Photo of ${s.ownerName}`} fill sizes="(min-width: 1024px) 24rem, 80vw" className="object-cover" />}
            </div>
            <p className="absolute inset-x-0 bottom-3 text-center font-hand text-2xl text-ink">{s.location}</p>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <RichText content={s.aboutLong} className="text-lg" />
          {s.education.length > 0 && (
            <div className="mt-10 rounded-3xl border-2 border-fg bg-surface p-6 shadow-ink-sm">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">Education</p>
              {s.education.map((e) => (
                <div key={e.institution + e.degree} className="mt-3">
                  <p className="font-display text-xl font-bold">
                    {e.degree}
                    {e.field && ` ${e.field}`}
                  </p>
                  <p className="text-muted">
                    {e.institution} · {educationDates(e)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Reveal>
      </section>

      {s.whatIDo.length > 0 && (
        <section className="border-y border-line bg-surface/60 py-24" aria-labelledby="what-i-do">
          <div className="container-page">
            <SectionHeading eyebrow="design → frontend → backend → QA" title="What I do" />
            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {s.whatIDo.map((w, i) => (
                <SketchToSolid key={w.area} note={i === 0 ? "the whole loop" : undefined}>
                  <article className="h-full rounded-3xl border-2 border-fg bg-bg p-7 shadow-ink-sm">
                    <span aria-hidden className="grid size-12 place-items-center rounded-full border-2 border-fg bg-accent font-display text-xl text-on-accent">
                      {areaIcon[w.area] ?? "✶"}
                    </span>
                    <p className="mt-6 font-mono text-xs text-muted">0{i + 1}</p>
                    <h3 className="mt-1 text-2xl font-bold">{w.title}</h3>
                    <p className="mt-2 text-muted">{w.description}</p>
                    <ul className="mt-5 flex flex-wrap gap-1.5" aria-label={`${w.title} tools`}>
                      {w.tools.map((t) => (
                        <li key={t}>
                          <Chip>{t}</Chip>
                        </li>
                      ))}
                    </ul>
                  </article>
                </SketchToSolid>
              ))}
            </div>
          </div>
        </section>
      )}

      {s.timeline.length > 0 && (
        <section className="container-page py-24 sm:py-32" aria-labelledby="story">
          <SectionHeading eyebrow="so far" title="The story" />
          <div className="mt-16">
            <StoryTimeline items={s.timeline} />
          </div>
        </section>
      )}

      {s.values.length > 0 && (
        <section className="container-page py-16" aria-label="Values">
          <SectionHeading eyebrow="what I believe" title="Values" />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {s.values.map((v, i) => (
              <Reveal key={v.title} delay={i * 0.1}>
                <article className="h-full border-t-2 border-fg pt-6">
                  <p className="font-display text-6xl font-bold text-accent-ink">{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="mt-4 text-2xl font-bold">{v.title}</h3>
                  <p className="mt-2 text-muted">{v.description}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {s.funFacts.length > 0 && (
        <section className="container-page py-24" aria-label="Fun facts">
          <p className="font-hand text-3xl text-accent-ink">fun facts, scribbled on sticky notes</p>
          <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {s.funFacts.map((f, i) => (
              <Reveal as="li" key={f} delay={i * 0.08}>
                <p className={cn("min-h-40 bg-[#fde68a] p-6 font-hand text-2xl leading-snug text-ink shadow-[0_18px_30px_-18px_rgb(0_0_0/0.45)] transition-transform hover:rotate-0", noteTilt[i % noteTilt.length])}>{f}</p>
              </Reveal>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
