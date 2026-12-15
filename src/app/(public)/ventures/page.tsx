import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { SketchToSolid } from "@/components/animations/sketch-to-solid";
import { StageTracker } from "@/components/sections/badges";
import { EmptyState, PageHeader } from "@/components/sections/page-header";
import { SmartImage } from "@/components/ui/smart-image";
import { getVentures } from "@/db/queries/content";
import { sectionRobots } from "@/db/queries/sections";
import { cn } from "@/lib/utils";

export const revalidate = 3600;
const metadata: Metadata = { title: "Ventures", alternates: { canonical: "/ventures" }, description: "Petal & Papers, a live handmade-gift startup with 30+ orders, and DSA Quest: the problem, the solution and where each one stands." };
export const generateMetadata = async (): Promise<Metadata> => ({ ...metadata, robots: await sectionRobots("/ventures") });

export default async function VenturesPage() {
  const ventures = await getVentures();
  return (
    <>
      <PageHeader eyebrow="ideas with a pulse" title="Ventures" description="Things I'm building beyond client work — from first sketch to first users." />
      <section className="container-page space-y-24 py-20">
        {ventures.length === 0 && <EmptyState title="nothing in the oven yet" message="Ventures will appear here." />}
        {ventures.map((v, i) => (
          <article key={v.slug} className={cn("grid items-center gap-10", v.coverImageUrl ? "lg:grid-cols-2 lg:gap-16" : "max-w-3xl")}>
            {v.coverImageUrl && <SketchToSolid note={`venture #${i + 1}`} className={cn(i % 2 === 1 && "lg:order-2")}>
              <Link href={`/ventures/${v.slug}`} data-cursor="View" className="relative block aspect-[4/3] overflow-hidden rounded-[2rem] border-2 border-fg bg-surface shadow-ink">
                <SmartImage src={v.coverImageUrl} alt={v.coverImageAlt ?? v.name} fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover transition-transform duration-700 hover:scale-[1.03]" />
              </Link>
            </SketchToSolid>}
            <div>
              <h2 className="mt-2 text-display-md font-bold">{v.name}</h2>
              <p className="mt-3 text-xl text-muted">{v.tagline}</p>
              <dl className="mt-8 space-y-5">
                <div>
                  <dt className="font-hand text-2xl text-accent-ink">the problem</dt>
                  <dd className="mt-1">{v.problem}</dd>
                </div>
                <div>
                  <dt className="font-hand text-2xl text-accent-ink">the fix</dt>
                  <dd className="mt-1">{v.solution}</dd>
                </div>
              </dl>
              <div className="mt-8">
                <StageTracker stage={v.stage} />
              </div>
              <Link href={`/ventures/${v.slug}`} className="group mt-8 inline-flex items-center gap-2 font-semibold">
                Read the story <ArrowUpRight className="size-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}
