import { ArrowUpRight, Download, Mail } from "lucide-react";
import Link from "next/link";

import { SocialIcon } from "@/components/layout/social-icon";
import { LevelBadge } from "@/components/sections/badges";
import { buttonVariants } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import type { SkillWithProjects } from "@/db/queries/content";
import type { PublicSettings } from "@/db/queries/settings";
import type { Achievement, Experience, Project } from "@/db/schema";
import { downloadUrl } from "@/lib/cloudinary/loader";
import { formatMonthYear, whatsappLink } from "@/lib/utils";

interface RecruiterSummaryProps {
  settings: PublicSettings;
  experiences: Experience[];
  projects: Project[];
  achievements: Achievement[];
  skills: SkillWithProjects[];
}

/**
 * Recruiter mode home: everything important on one calm, scannable page — no motion,
 * resume download front and centre.
 */
export function RecruiterSummary({ settings: s, experiences, projects, achievements, skills }: RecruiterSummaryProps) {
  const topSkills = skills.filter((sk) => sk.category !== "soft" && sk.proficiency >= 4).map((sk) => sk.name);

  return (
    <div className="container-page max-w-5xl py-12 sm:py-16">
      <section aria-labelledby="summary-name" className="rounded-[2rem] border-2 border-fg bg-surface p-7 shadow-ink-lg sm:p-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Recruiter summary · {s.availabilityNote || s.availability}</p>
        <h1 id="summary-name" className="mt-3 text-5xl font-bold sm:text-6xl">
          {s.ownerName}
        </h1>
        <p className="mt-2 text-xl font-semibold text-accent-ink">{s.heroRoles.join(" · ")}</p>
        <p className="mt-5 max-w-3xl text-lg">{s.aboutShort}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={s.resumeUrl ? downloadUrl(s.resumeUrl) : "/resume"} {...(s.resumeUrl ? { download: true } : {})} className={buttonVariants({ size: "lg" })}>
            <Download aria-hidden /> {s.resumeUrl ? "Download resume (PDF)" : "View resume"}
          </a>
          <a href={`mailto:${s.email}`} className={buttonVariants({ size: "lg", variant: "outline" })}>
            <Mail aria-hidden /> {s.email}
          </a>
          {s.whatsappNumber && (
            <a href={whatsappLink(s.whatsappNumber, s.whatsappMessage)} target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: "lg", variant: "ghost" })}>
              <SocialIcon platform="whatsapp" className="size-4" /> WhatsApp
            </a>
          )}
        </div>
        {topSkills.length > 0 && (
          <ul className="mt-8 flex flex-wrap gap-1.5" aria-label="Core skills">
            {topSkills.map((sk) => (
              <li key={sk}>
                <Chip>{sk}</Chip>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <section aria-labelledby="sum-exp">
          <h2 id="sum-exp" className="border-b-2 border-fg pb-2 text-2xl font-bold">
            Experience
          </h2>
          <ul className="mt-4 space-y-5">
            {experiences.map((e) => (
              <li key={e.id}>
                <p className="font-semibold">
                  {e.role} — {e.company}
                </p>
                <p className="font-mono text-xs text-muted">
                  {formatMonthYear(e.startDate)} – {e.isCurrent ? "Present" : formatMonthYear(e.endDate)}
                </p>
                <p className="mt-1 text-sm text-muted">{e.description}</p>
              </li>
            ))}
          </ul>
          {s.education.length > 0 && (
            <>
              <h2 className="mt-10 border-b-2 border-fg pb-2 text-2xl font-bold">Education</h2>
              <ul className="mt-4 space-y-3">
                {s.education.map((ed) => (
                  <li key={ed.institution}>
                    <p className="font-semibold">
                      {ed.degree} {ed.field}
                    </p>
                    <p className="text-sm text-muted">
                      {ed.institution} · {ed.start}–{ed.current ? "present" : ed.end}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section aria-labelledby="sum-proj">
          <h2 id="sum-proj" className="border-b-2 border-fg pb-2 text-2xl font-bold">
            Key projects
          </h2>
          <ul className="mt-4 space-y-4">
            {projects.slice(0, 4).map((p) => (
              <li key={p.slug}>
                <Link href={`/projects/${p.slug}`} className="group inline-flex items-center gap-1 font-semibold hover:text-accent-ink">
                  {p.title} <ArrowUpRight className="size-4" aria-hidden />
                </Link>
                <p className="text-sm text-muted">{p.summary}</p>
              </li>
            ))}
          </ul>

          <h2 className="mt-10 border-b-2 border-fg pb-2 text-2xl font-bold">Achievements</h2>
          <ul className="mt-4 space-y-3">
            {achievements.slice(0, 5).map((a) => (
              <li key={a.slug} className="flex flex-wrap items-center gap-2">
                <Link href={`/achievements/${a.slug}`} className="font-semibold hover:text-accent-ink">
                  {a.title}
                </Link>
                <LevelBadge level={a.level} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <p className="mt-12 text-center text-sm text-muted">
        Want the full experience? Switch to <span className="font-semibold text-fg">Explorer</span> mode in the navbar.
      </p>
    </div>
  );
}
