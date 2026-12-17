import { ArrowUpRight, Download, Mail } from "lucide-react";
import Link from "next/link";

import { SocialIcon } from "@/components/layout/social-icon";
import { AchievementBadges } from "@/components/sections/badges";
import { buttonVariants } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import type { SkillWithProjects } from "@/db/queries/content";
import type { PublicSettings } from "@/db/queries/settings";
import type { Achievement, Experience, Project } from "@/db/schema";
import { isInProgress } from "@/lib/achievements";
import { RESUME_HREF } from "@/lib/site";
import { cn, formatMonthYear, whatsappLink } from "@/lib/utils";
import type { SocialPlatform } from "@/types/content";

interface RecruiterSummaryProps {
  settings: PublicSettings;
  experiences: Experience[];
  projects: Project[];
  achievements: Achievement[];
  skills: SkillWithProjects[];
}

/** Profiles recruiters check first, in this order; anything else stays in the footer. */
const PROFILE_ORDER: SocialPlatform[] = ["linkedin", "github", "website", "behance", "dribbble"];

const isWebLink = (url: string) => /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(url.trim());

function SectionHeading({ id, children, count }: { id?: string; children: React.ReactNode; count?: number }) {
  return (
    <h2 id={id} className="flex items-baseline justify-between gap-3 border-b-2 border-fg pb-2 text-2xl font-bold">
      {children}
      {count ? <span className="font-mono text-xs font-medium text-muted">{String(count).padStart(2, "0")}</span> : null}
    </h2>
  );
}

/**
 * Recruiter mode home: everything important on one calm, scannable page — no motion,
 * resume and profiles front and centre. Sections sit in aligned rows
 * (Experience | Key projects, then Education | Achievements) so neither column trails off.
 */
export function RecruiterSummary({ settings: s, experiences, projects, achievements, skills }: RecruiterSummaryProps) {
  // Strong skills plus everything the shown projects actually use.
  const topSkills = skills.filter((sk) => sk.category !== "soft" && (sk.proficiency >= 4 || sk.projects.length > 0)).map((sk) => sk.name);
  const results = achievements.filter((a) => !isInProgress(a)).slice(0, 6);
  const keyProjects = projects.slice(0, 3);
  const profiles = s.socials
    .filter((l) => PROFILE_ORDER.includes(l.platform) && isWebLink(l.url))
    .sort((a, b) => PROFILE_ORDER.indexOf(a.platform) - PROFILE_ORDER.indexOf(b.platform));
  const hasEducation = s.education.length > 0;

  return (
    <div className="container-page max-w-6xl py-12 sm:py-16">
      <section aria-labelledby="summary-name" className="rounded-[2rem] border-2 border-fg bg-surface p-7 shadow-ink-lg sm:p-10">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">Recruiter summary · {s.availabilityNote || s.availability}</p>
        {/* The Explorer hero holds the page's <h1>; only one of the two is ever displayed. */}
        <p id="summary-name" role="heading" aria-level={1} className="mt-3 font-display text-5xl font-bold tracking-tight sm:text-6xl">
          {s.ownerName}
        </p>
        <p className="mt-2 text-xl font-semibold text-accent-ink">{s.heroRoles.join(" · ")}</p>
        <p className="mt-5 max-w-[70ch] text-lg">{s.aboutShort}</p>
        {s.lookingFor && <p className="mt-3 max-w-[70ch] font-medium">{s.lookingFor}</p>}

        {/* Phones: resume full width, profiles two-up beneath it. */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
          <a href={RESUME_HREF} download className={cn(buttonVariants({ size: "lg" }), "col-span-2")}>
            <Download aria-hidden /> Download resume (PDF)
          </a>
          {profiles.map((l, i) => (
            <a
              key={l.url}
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${l.label || l.platform} profile (opens in a new tab)`}
              className={cn(buttonVariants({ size: "lg", variant: "outline" }), profiles.length % 2 === 1 && i === profiles.length - 1 && "col-span-2")}
            >
              <SocialIcon platform={l.platform} className="size-4" /> {l.label || l.platform}
            </a>
          ))}
        </div>

        {(s.email || s.whatsappNumber) && (
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm" aria-label="Contact">
            {s.email && (
              <li>
                <a href={`mailto:${s.email}`} className="inline-flex items-center gap-2 font-medium underline-offset-4 hover:text-accent-ink hover:underline">
                  <Mail className="size-4" aria-hidden /> {s.email}
                </a>
              </li>
            )}
            {s.whatsappNumber && (
              <li>
                <a
                  href={whatsappLink(s.whatsappNumber, s.whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-medium underline-offset-4 hover:text-accent-ink hover:underline"
                >
                  <SocialIcon platform="whatsapp" className="size-4" /> WhatsApp
                </a>
              </li>
            )}
          </ul>
        )}

        {topSkills.length > 0 && (
          <ul className="mt-8 flex flex-wrap gap-1.5 border-t border-line pt-6" aria-label="Core skills">
            {topSkills.map((sk) => (
              <li key={sk}>
                <Chip>{sk}</Chip>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Row 1: two equal columns. */}
      <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-10">
        {experiences.length > 0 && (
          <section aria-labelledby="sum-exp" className={cn(keyProjects.length === 0 && "md:col-span-2")}>
            <SectionHeading id="sum-exp" count={experiences.length}>
              Experience
            </SectionHeading>
            <ul className="mt-5 space-y-6">
              {experiences.map((e) => (
                <li key={e.id} className="border-l-2 border-accent pl-4">
                  <p className="font-semibold">
                    {e.role} <span className="font-normal text-muted">at</span> {e.company}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-muted">
                    {formatMonthYear(e.startDate)} – {e.isCurrent ? "Present" : formatMonthYear(e.endDate)}
                  </p>
                  {e.description && <p className="mt-2 line-clamp-3 text-muted">{e.description}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {keyProjects.length > 0 && (
          <section aria-labelledby="sum-proj" className={cn(experiences.length === 0 && "md:col-span-2")}>
            <SectionHeading id="sum-proj" count={keyProjects.length}>
              Key projects
            </SectionHeading>
            <ul className="mt-5 space-y-6">
              {keyProjects.map((p) => (
                <li key={p.slug} className="border-l-2 border-teal pl-4">
                  <Link href={`/projects/${p.slug}`} className="group inline-flex items-center gap-1 font-semibold hover:text-accent-ink">
                    {p.title} <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                  {p.summary && <p className="mt-1 line-clamp-2 text-muted">{p.summary}</p>}
                  {p.techStack.length > 0 && <p className="mt-1.5 font-mono text-xs text-muted">{p.techStack.slice(0, 6).join(" · ")}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Row 2: Education (narrow) beside Achievements (wide, two-up cards); either takes the full width alone. */}
      {(hasEducation || results.length > 0) && (
        <div className="mt-14 grid gap-12 md:grid-cols-3 md:gap-10">
          {hasEducation && (
            <section aria-labelledby="sum-edu" className={cn(results.length === 0 && "md:col-span-3")}>
              <SectionHeading id="sum-edu">Education</SectionHeading>
              <ul className="mt-5 space-y-4">
                {s.education.map((ed) => (
                  <li key={`${ed.institution}-${ed.start}`} className="rounded-2xl border border-line bg-surface p-4">
                    <p className="font-semibold">{[ed.degree, ed.field].filter(Boolean).join(" ")}</p>
                    <p className="mt-1 text-sm">{ed.institution}</p>
                    <p className="mt-1 font-mono text-xs text-muted">
                      {ed.start} – {ed.end || "Present"}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {results.length > 0 && (
            <section aria-labelledby="sum-ach" className={cn(hasEducation ? "md:col-span-2" : "md:col-span-3")}>
              <SectionHeading id="sum-ach" count={results.length}>
                Achievements
              </SectionHeading>
              <ul className={cn("mt-5 grid gap-4 sm:grid-cols-2", !hasEducation && "lg:grid-cols-3")}>
                {results.map((a) => (
                  <li key={a.slug}>
                    <Link
                      href={`/achievements/${a.slug}`}
                      className="flex h-full flex-col rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-fg"
                    >
                      <span className="font-semibold leading-snug">{a.title}</span>
                      <span className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                        <AchievementBadges outcome={a.outcome} level={a.level} />
                        <span className="font-mono text-xs text-muted">{formatMonthYear(a.date)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/achievements" className="mt-4 inline-flex items-center gap-1 text-sm font-medium hover:text-accent-ink">
                All achievements <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </section>
          )}
        </div>
      )}

      <p className="mt-14 border-t border-line pt-6 text-center text-sm text-muted">
        Want the full experience? Switch to <span className="font-semibold text-fg">Explorer</span> mode in the navbar.
      </p>
    </div>
  );
}
