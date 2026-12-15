import type { Metadata } from "next";
import Link from "next/link";

import { Reveal } from "@/components/animations/reveal";
import { EmptyState, PageHeader } from "@/components/sections/page-header";
import { SmartImage } from "@/components/ui/smart-image";
import { getEvents } from "@/db/queries/content";
import { sectionRobots } from "@/db/queries/sections";
import { formatEventDate } from "@/lib/utils";

export const revalidate = 3600;
const metadata: Metadata = { title: "Leadership", alternates: { canonical: "/leadership" }, description: "Events I've initiated, organised and led — the Synapse tech fest and the VBYLD 2027 team." };
export const generateMetadata = async (): Promise<Metadata> => ({ ...metadata, robots: await sectionRobots("/leadership") });

export default async function LeadershipPage() {
  const events = await getEvents();
  return (
    <>
      <PageHeader eyebrow="if you want a stage, build one" title="Leadership" description="Events I've initiated, organised and teams I've led." />
      <section className="container-page py-20">
        {events.length === 0 && <EmptyState title="no events yet" message="Events will appear here." />}
        <ul className="grid gap-10 md:grid-cols-2">
          {events.map((e, i) => (
            <Reveal as="li" key={e.slug} delay={i * 0.08}>
              <Link href={`/leadership/${e.slug}`} data-cursor="View" className="group block h-full rounded-3xl border-2 border-fg bg-surface p-7 shadow-ink-sm">
                {e.coverImageUrl && <div className="polaroid tape relative mb-8" style={{ rotate: `${i % 2 ? 1.5 : -1.5}deg` }}>
                  <div className="relative aspect-[4/3] overflow-hidden bg-paper">
                    <SmartImage src={e.coverImageUrl} alt={e.coverImageAlt ?? e.name} fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                  </div>
                </div>}
                <p className="font-hand text-2xl text-accent-ink">{e.role}</p>
                <h2 className="mt-1 text-3xl font-bold group-hover:text-accent-ink">{e.name}</h2>
                <p className="mt-1 font-mono text-xs uppercase tracking-wider text-muted">
                  {formatEventDate(e.date)}
                  {e.location && ` · ${e.location}`}
                </p>
                <p className="mt-3 text-muted">{e.description}</p>
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>
    </>
  );
}
