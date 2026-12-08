import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  Counter,
  Magnetic,
  ParallaxImage,
  Reveal,
  SketchArrow,
  SketchCircle,
  SketchSpark,
  SketchToSolid,
  SketchUnderline,
  SplitText,
} from "@/components/animations";
import { SketchbookScroll } from "@/components/animations/sketchbook-scroll";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";

export const metadata: Metadata = { title: "Lab", robots: { index: false, follow: false } };
// Evaluated per request so ENABLE_LAB is read at runtime, not baked in at build time.
export const dynamic = "force-dynamic";

/**
 * Design-system playground for every animation primitive. Dev-only:
 * 404s in production unless ENABLE_LAB=true.
 */
export default function LabPage() {
  if (process.env.NODE_ENV === "production" && process.env.ENABLE_LAB !== "true") notFound();

  return (
    <div className="pb-40">
      {/* SplitText + DrawSVG marks + Magnetic + cursor labels */}
      <section className="bg-dots dark:bg-blueprint">
        <div className="container-page py-28">
          <Chip tone="accent">design system · lab</Chip>
          <SplitText as="h1" immediate text="Sketch first, then code." className="mt-6 block text-display-xl font-bold" />
          <p className="mt-6 max-w-xl text-lg text-muted">
            Every primitive below respects <span className="relative inline-block">reduced motion<SketchUnderline delay={0.8} /></span> and
            recruiter mode. Hover the buttons, then{" "}
            <span className="relative inline-block px-1">
              scroll
              <SketchCircle delay={1.2} />
            </span>
            .
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Magnetic>
              <Button size="lg" data-cursor="Open">Magnetic + “Open”</Button>
            </Magnetic>
            <Magnetic strength={0.5}>
              <Button size="lg" variant="outline" data-cursor="Copy">Cursor says “Copy”</Button>
            </Magnetic>
            <SketchArrow className="-rotate-12" delay={1.5} />
            <SketchSpark delay={2} />
          </div>
        </div>
      </section>

      {/* Reveal grid */}
      <section className="container-page mt-24">
        <h2 className="text-display-md font-bold">Reveal</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {["Design", "Build", "Test"].map((t, i) => (
            <Reveal key={t} delay={i * 0.12}>
              <Card interactive className="p-8" data-cursor="View">
                <p className="font-mono text-xs text-muted">0{i + 1}</p>
                <p className="mt-6 font-display text-3xl font-bold">{t}</p>
                <p className="mt-2 text-muted">Card with ink shadow, hover lift and a “View” cursor.</p>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      {/* SketchToSolid */}
      <section className="container-page mt-40">
        <h2 className="text-display-md font-bold">Sketch → Solid</h2>
        <p className="mt-2 text-muted">Scroll slowly: pencil wireframe first, then the ink fills in. Scroll back up to rewind.</p>
        <div className="mt-24 grid gap-16 md:grid-cols-2">
          <SketchToSolid note="v0.1 — feature card" variant="text">
            <Card className="h-full p-10">
              <Chip tone="teal">case study</Chip>
              <p className="mt-6 font-display text-4xl font-bold leading-tight">From napkin to production.</p>
              <p className="mt-4 text-muted">This polished card started life as three wobbly lines on paper.</p>
            </Card>
          </SketchToSolid>
          <SketchToSolid note="hero shot" variant="image">
            <ParallaxImage src="/seed/project-1.svg" alt="Placeholder wireframe illustration" className="aspect-[4/3] rounded-3xl border-2 border-fg" tilt />
          </SketchToSolid>
        </div>
      </section>

      {/* Counters */}
      <section className="container-page mt-40">
        <h2 className="text-display-md font-bold">Counters</h2>
        <dl className="mt-10 grid grid-cols-2 gap-6 md:grid-cols-4">
          {[
            { label: "Projects", value: 12, suffix: "+" },
            { label: "Registrations", value: 300, suffix: "+" },
            { label: "Retention", value: 80, suffix: "%" },
            { label: "Avg. rating", value: 4.9, decimals: 1 },
          ].map((s) => (
            <Card key={s.label} tone="paper" className="p-6">
              <dt className="font-mono text-xs uppercase tracking-widest text-muted">{s.label}</dt>
              <dd className="mt-3 font-display text-5xl font-bold">
                <Counter value={s.value} suffix={s.suffix} decimals={s.decimals} />
              </dd>
            </Card>
          ))}
        </dl>
      </section>

      {/* GSAP pinned horizontal scene */}
      <section className="mt-40">
        <div className="container-page">
          <h2 className="text-display-md font-bold">GSAP · pinned sketchbook</h2>
          <p className="mt-2 text-muted">Lazy-loaded GSAP + ScrollTrigger, synced with Lenis.</p>
        </div>
        <SketchbookScroll>
          {Array.from({ length: 6 }, (_, i) => (
            <Card key={i} data-page tone="tape" className="h-[60vh] w-[78vw] shrink-0 snap-center p-10 sm:w-[46vw] lg:w-[34vw]">
              <p className="font-hand text-3xl text-accent-ink">page {i + 1}</p>
              <p className="mt-4 font-display text-4xl font-bold">Sketchbook spread</p>
            </Card>
          ))}
        </SketchbookScroll>
      </section>

      {/* Transitions */}
      <section className="container-page mt-40">
        <h2 className="text-display-md font-bold">Ink transition</h2>
        <p className="mt-2 text-muted">Click a link — ink floods from the pointer, then wipes off the next page.</p>
        <div className="mt-8 flex gap-4">
          <Link href="/" className="font-medium underline decoration-accent decoration-2 underline-offset-4">Go home</Link>
          <Link href="/projects" className="font-medium underline decoration-accent decoration-2 underline-offset-4">Go to /projects</Link>
        </div>
      </section>
    </div>
  );
}
