import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Magnetic } from "@/components/animations/magnetic";
import { AchievementBadges } from "@/components/sections/badges";
import { buttonVariants } from "@/components/ui/button";
import { PrintButton } from "@/components/ui/print-button";
import { getAchievements, getExperiences, getFeaturedProjects, getSkillsWithProjects } from "@/db/queries/content";
import { getSiteSettings } from "@/db/queries/settings";
import { isInProgress } from "@/lib/achievements";
import { RESUME_HREF } from "@/lib/site";
import { educationDates, formatMonthYear } from "@/lib/utils";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Resume", alternates: { canonical: "/resume" }, description: "Srabani Nahak's resume: experience, selected projects, achievements and skills, with a PDF to download." };

const SKILL_GROUPS = [
  { key: "design", label: "Design" },
  { key: "frontend", label: "Frontend" },
  { key: "backend", label: "Backend" },
  { key: "qa", label: "QA" },
  { key: "tools", label: "Tools" },
] as const;

/** Print-friendly web resume. Content comes from the same tables as the rest of the site. */
export default async function ResumePage() {
  const [s, experiences, projects, achievements, skills] = await Promise.all([
    getSiteSettings(),
    getExperiences(),
    getFeaturedProjects(),
    getAchievements().then((all) => all.filter((a) => !isInProgress(a))),
    getSkillsWithProjects(),
  ]);
  if (!s) return null;

  return (
    <div className="container-page max-w-4xl py-14">
      <div className="no-print mb-10 flex flex-wrap items-center justify-between gap-4">
        <p className="font-hand text-2xl text-accent-ink">the one-pager</p>
        <div className="flex flex-wrap gap-3">
          <PrintButton />
          <Magnetic>
            <a href={RESUME_HREF} download data-cursor="Download" className={buttonVariants()}>
              <Download aria-hidden /> Download PDF
            </a>
          </Magnetic>
        </div>
      </div>

      <article className="rounded-[2rem] border-2 border-fg bg-surface p-7 shadow-ink-lg print:border-0 print:p-0 print:shadow-none sm:p-12">
        <header className="border-b-2 border-fg pb-8">
          <h1 className="text-5xl font-bold">{s.ownerName}</h1>
          <p className="mt-2 text-xl text-accent-ink">{s.heroRoles.join(" · ")}</p>
          <p className="mt-4 font-mono text-sm text-muted">
            {[s.email, s.location, ...s.socials.map((x) => x.url.replace(/^https?:\/\/(www\.)?/, ""))].filter(Boolean).join("  ·  ")}
          </p>
          <p className="mt-6 text-lg">{s.aboutShort}</p>
        </header>

        <Section title="Experience">
          {experiences.map((e) => (
            <div key={e.id} className="break-inside-avoid">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-xl font-bold">
                  {e.role} · {e.company}
                </h3>
                <p className="font-mono text-sm text-muted">
                  {formatMonthYear(e.startDate)} – {e.isCurrent ? "Present" : formatMonthYear(e.endDate)}
                </p>
              </div>
              <ul className="prose-sketch mt-2 list-disc space-y-1 pl-5 text-base marker:text-accent">
                {e.responsibilities.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          ))}
        </Section>

        {s.education.length > 0 && (
          <Section title="Education">
            {s.education.map((e) => (
              <div key={e.institution + e.degree} className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-xl font-bold">
                  {e.degree} {e.field} · {e.institution}
                </h3>
                <p className="font-mono text-sm text-muted">
                  {educationDates(e)}
                </p>
              </div>
            ))}
          </Section>
        )}

        <Section title="Selected projects">
          {projects.map((p) => (
            <div key={p.slug} className="break-inside-avoid">
              <h3 className="text-xl font-bold">
                <Link href={`/projects/${p.slug}`} className="hover:text-accent-ink">
                  {p.title}
                </Link>
                {p.role && <span className="text-base font-normal text-muted"> — {p.role}</span>}
              </h3>
              {p.summary && <p className="mt-1">{p.summary}</p>}
              <p className="mt-1 font-mono text-xs text-muted">{p.techStack.slice(0, 8).join(" · ")}</p>
            </div>
          ))}
        </Section>

        <Section title="Achievements & leadership">
          <ul className="space-y-3">
            {achievements.map((a) => (
              <li key={a.slug} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-semibold">{a.title}</span>
                <AchievementBadges outcome={a.outcome} level={a.level} />
                <span className="font-mono text-xs text-muted">{formatMonthYear(a.date)}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Skills">
          <dl className="grid gap-3 sm:grid-cols-2">
            {SKILL_GROUPS.map((g) => {
              const names = skills.filter((sk) => sk.category === g.key).map((sk) => sk.name);
              return names.length ? (
                <div key={g.key}>
                  <dt className="font-mono text-xs uppercase tracking-[0.16em] text-muted">{g.label}</dt>
                  <dd>{names.join(", ")}</dd>
                </div>
              ) : null;
            })}
          </dl>
        </Section>
      </article>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-line py-8 last:border-0">
      <h2 className="mb-5 font-mono text-xs uppercase tracking-[0.2em] text-accent-ink">{title}</h2>
      <div className="space-y-6">{children}</div>
    </section>
  );
}
