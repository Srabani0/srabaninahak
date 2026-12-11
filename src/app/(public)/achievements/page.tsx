import type { Metadata } from "next";
import Link from "next/link";

import { Reveal } from "@/components/animations/reveal";
import { AchievementsViews } from "@/components/sections/achievements/achievements-views";
import { AchievementBadges } from "@/components/sections/badges";
import { EmptyState, PageHeader } from "@/components/sections/page-header";
import { SmartImage } from "@/components/ui/smart-image";
import { getAchievements } from "@/db/queries/content";
import { formatDate } from "@/lib/utils";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Achievements",
  alternates: { canonical: "/achievements" },
  description: "Srabani Nahak's awards and milestones — winner of the University Startup & Innovation Competition 2026, VBYLD 2027 state level, founder of the Synapse tech fest.",
  openGraph: { title: "Achievements · Srabani Nahak", description: "Wins, competitions and leadership — from college to state level." },
};

/** Constellation (interactive night sky) + timeline list grouped by year. */
export default async function AchievementsPage() {
  const achievements = await getAchievements();
  const byYear = Object.entries(
    achievements.reduce<Record<string, typeof achievements>>((acc, a) => {
      (acc[a.date.slice(0, 4)] ??= []).push(a);
      return acc;
    }, {}),
  ).sort(([a], [b]) => Number(b) - Number(a));

  return (
    <>
      <PageHeader index="03" eyebrow="small stars, big sky" title="Achievements" description="Recognition, competitions and milestones — grouped by year." />
      <section className="container-page py-16">
        {byYear.length === 0 ? (
          <EmptyState title="the sky is clear (for now)" message="Achievements will appear here once published." />
        ) : (
          <AchievementsViews
            stars={achievements.map(({ slug, title, date, level, category, organizer, outcome }) => ({ slug, title, date, level, category, organizer, outcome }))}
            list={byYear.map(([year, items]) => (
          <div key={year} className="grid gap-8 border-b border-line py-12 lg:grid-cols-[10rem_1fr]">
            <h2 className="font-display text-6xl font-bold text-accent lg:sticky lg:top-28 lg:self-start">{year}</h2>
            <ul className="grid gap-6 md:grid-cols-2">
              {items.map((a, i) => (
                <Reveal as="li" key={a.slug} delay={i * 0.06}>
                  <Link href={`/achievements/${a.slug}`} data-cursor="View" className="group flex h-full gap-5 rounded-3xl border-2 border-fg bg-surface p-5 shadow-ink-sm transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-ink">
                    {a.coverImageUrl && (
                      <span className="relative hidden aspect-square w-28 shrink-0 overflow-hidden rounded-2xl border-2 border-fg sm:block">
                        <SmartImage src={a.coverImageUrl} alt={a.coverImageAlt ?? ""} fill sizes="112px" className="object-cover" />
                      </span>
                    )}
                    <span className="flex flex-col">
                      <span className="flex flex-wrap items-center gap-2">
                        <AchievementBadges outcome={a.outcome} level={a.level} />
                        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">{a.category}</span>
                      </span>
                      <span className="mt-3 font-display text-xl font-bold group-hover:text-accent-ink">{a.title}</span>
                      <span className="mt-1 text-sm text-muted">
                        {[a.organizer, formatDate(a.date)].filter(Boolean).join(" · ")}
                      </span>
                      <span className="mt-2 line-clamp-2 text-sm">{a.description}</span>
                    </span>
                  </Link>
                </Reveal>
              ))}
            </ul>
          </div>
            ))}
          />
        )}
      </section>
    </>
  );
}
