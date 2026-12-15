import type { Metadata } from "next";
import Link from "next/link";

import { Reveal } from "@/components/animations/reveal";
import { AchievementsViews } from "@/components/sections/achievements/achievements-views";
import { AchievementBadges } from "@/components/sections/badges";
import { EmptyState, PageHeader } from "@/components/sections/page-header";
import { SmartImage } from "@/components/ui/smart-image";
import { getAchievements } from "@/db/queries/content";
import { sectionRobots } from "@/db/queries/sections";
import { isInProgress } from "@/lib/achievements";
import { formatEventDate } from "@/lib/utils";

export const revalidate = 3600;
const metadata: Metadata = {
  title: "Achievements",
  alternates: { canonical: "/achievements" },
  description: "Srabani Nahak's awards and milestones — winner of the University Startup & Innovation Competition 2026, 2nd place at the VBYLD 2027 district round, founder of the Synapse tech fest.",
  openGraph: { title: "Achievements · Srabani Nahak", description: "Wins, competitions and leadership — from college to state level." },
};
export const generateMetadata = async (): Promise<Metadata> => ({ ...metadata, robots: await sectionRobots("/achievements") });

/** Constellation (interactive night sky) + timeline list grouped by year. */
export default async function AchievementsPage() {
  const achievements = await getAchievements();
  const results = achievements.filter((a) => !isInProgress(a));
  const pending = achievements.filter(isInProgress);
  const byYear = Object.entries(
    results.reduce<Record<string, typeof achievements>>((acc, a) => {
      (acc[a.date.slice(0, 4)] ??= []).push(a);
      return acc;
    }, {}),
  )
    .sort(([a], [b]) => Number(b) - Number(a))
    .map(([year, items]) => [year, [...items].sort((a, b) => b.date.localeCompare(a.date))] as const);

  return (
    <>
      <PageHeader eyebrow="small stars, big sky" title="Achievements" description="Recognition, competitions and milestones — grouped by year." />
      <section className="container-page py-16">
        {achievements.length === 0 ? (
          <EmptyState title="the sky is clear (for now)" message="Achievements will appear here once published." />
        ) : (
          <AchievementsViews
            stars={results.map(({ slug, title, date, level, category, organizer, outcome }) => ({ slug, title, date, level, category, organizer, outcome }))}
            list={byYear.map(([year, items]) => (
          <div key={year} className="grid gap-8 border-b border-line py-12 lg:grid-cols-[10rem_1fr]">
            <h2 className="font-display text-6xl font-bold text-accent-ink lg:sticky lg:top-28 lg:self-start">{year}</h2>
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
                        <span className="font-mono text-xs uppercase tracking-wider text-muted">{a.category}</span>
                      </span>
                      <span className="mt-3 font-display text-xl font-bold group-hover:text-accent-ink">{a.title}</span>
                      <span className="mt-1 text-sm text-muted">
                        {[a.organizer, formatEventDate(a.date)].filter(Boolean).join(" · ")}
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

        {pending.length > 0 && (
          <div className="grid gap-8 py-12 lg:grid-cols-[10rem_1fr]">
            <h2 className="font-hand text-4xl text-accent-ink">in progress</h2>
            <ul className="space-y-4">
              {pending.map((a) => (
                <li key={a.slug}>
                  <Link href={`/achievements/${a.slug}`} className="group flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border-2 border-dashed border-fg/40 p-5 hover:border-fg">
                    <AchievementBadges outcome={a.outcome} level={a.level} />
                    <span className="font-semibold group-hover:text-accent-ink">{a.title}</span>
                    <span className="text-sm text-muted">{[a.organizer, formatEventDate(a.date)].filter(Boolean).join(" · ")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </>
  );
}
