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
  description:
    "Srabani Nahak's awards and milestones — winner of the University Startup & Innovation Competition 2026, 2nd place at the VBYLD 2027 district round, founder of the Synapse tech fest.",
  openGraph: { title: "Achievements · Srabani Nahak", description: "Wins, competitions and leadership — from college to state level." },
};
export const generateMetadata = async (): Promise<Metadata> => ({ ...metadata, robots: await sectionRobots("/achievements") });

/** List in the order set in Admin → Achievements + constellation (interactive night sky). */
export default async function AchievementsPage() {
  const achievements = await getAchievements();
  const stars = achievements.filter((a) => !isInProgress(a));

  return (
    <>
      <PageHeader eyebrow="small stars, big sky" title="Achievements" description="Recognition, competitions and milestones." />
      <section className="container-page py-16">
        {achievements.length === 0 ? (
          <EmptyState title="the sky is clear (for now)" message="Achievements will appear here once published." />
        ) : (
          <AchievementsViews
            stars={stars.map(({ slug, title, date, level, category, organizer, outcome }) => ({ slug, title, date, level, category, organizer, outcome }))}
            list={
              <ul className="grid gap-6 py-8 md:grid-cols-2">
                {achievements.map((a, i) => (
                  <Reveal as="li" key={a.slug} delay={Math.min(i, 5) * 0.06}>
                    <Link
                      href={`/achievements/${a.slug}`}
                      data-cursor="View"
                      className="group border-fg bg-surface shadow-ink-sm hover:shadow-ink flex h-full gap-5 rounded-3xl border-2 p-5 transition-[transform,box-shadow] hover:-translate-y-0.5"
                    >
                      {a.coverImageUrl && (
                        <span className="border-fg relative hidden aspect-square w-28 shrink-0 overflow-hidden rounded-2xl border-2 sm:block">
                          <SmartImage src={a.coverImageUrl} alt={a.coverImageAlt ?? ""} fill sizes="112px" className="object-cover" />
                        </span>
                      )}
                      <span className="flex flex-col">
                        <span className="flex flex-wrap items-center gap-2">
                          <AchievementBadges outcome={a.outcome} level={a.level} />
                          <span className="text-muted font-mono text-xs tracking-wider uppercase">{a.category}</span>
                        </span>
                        <span className="font-display group-hover:text-accent-ink mt-3 text-xl font-bold">{a.title}</span>
                        <span className="text-muted mt-1 text-sm">{[a.organizer, formatEventDate(a.date)].filter(Boolean).join(" · ")}</span>
                        <span className="mt-2 line-clamp-2 text-sm">{a.description}</span>
                      </span>
                    </Link>
                  </Reveal>
                ))}
              </ul>
            }
          />
        )}
      </section>
    </>
  );
}
