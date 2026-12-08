"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { ProficiencyDots } from "@/components/sections/badges";
import type { SkillWithProjects } from "@/db/queries/content";
import type { SkillCategory } from "@/db/schema";
import { cn } from "@/lib/utils";

const CATEGORIES: { key: SkillCategory; label: string; note: string }[] = [
  { key: "design", label: "Design", note: "sketch it" },
  { key: "frontend", label: "Frontend", note: "make it real" },
  { key: "backend", label: "Backend", note: "make it work" },
  { key: "qa", label: "QA", note: "make sure" },
  { key: "tools", label: "Tools", note: "daily drivers" },
  { key: "soft", label: "Soft skills", note: "the human bits" },
];

/**
 * Interactive skill map: pick a skill to see its proficiency and the projects that used it.
 * Selection is mirrored to ?skill=… so project pages can deep-link here.
 */
export function SkillMap({ skills }: { skills: SkillWithProjects[] }) {
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const name = new URLSearchParams(window.location.search).get("skill");
    if (name) setSelected(skills.find((s) => s.name.toLowerCase() === name.toLowerCase())?.id ?? null);
  }, [skills]);

  const current = useMemo(() => skills.find((s) => s.id === selected) ?? null, [skills, selected]);

  const select = (skill: SkillWithProjects) => {
    const next = selected === skill.id ? null : skill.id;
    setSelected(next);
    window.history.replaceState(null, "", next ? `?skill=${encodeURIComponent(skill.name)}` : window.location.pathname);
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
        {CATEGORIES.map((cat) => {
          const list = skills.filter((s) => s.category === cat.key);
          if (list.length === 0) return null;
          return (
            <section key={cat.key} aria-labelledby={`cat-${cat.key}`}>
              <div className="flex items-baseline justify-between border-b-2 border-fg pb-2">
                <h2 id={`cat-${cat.key}`} className="text-2xl font-bold">
                  {cat.label}
                </h2>
                <span className="font-hand text-xl text-accent-ink">{cat.note}</span>
              </div>
              <ul className="mt-4 space-y-1">
                {list.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      aria-pressed={selected === s.id}
                      onClick={() => select(s)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                        selected === s.id ? "bg-fg text-bg" : "hover:bg-fg/[0.05]",
                      )}
                    >
                      <span className="font-medium">{s.name}</span>
                      <span className="flex items-center gap-3">
                        {s.projects.length > 0 && <span className="font-mono text-[10px] opacity-60">{s.projects.length} proj</span>}
                        <ProficiencyDots value={s.proficiency} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <aside aria-live="polite" className="lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-3xl border-2 border-fg bg-surface p-7 shadow-ink">
          {current ? (
            <>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">{CATEGORIES.find((c) => c.key === current.category)?.label}</p>
              <h3 className="mt-2 font-display text-3xl font-bold">{current.name}</h3>
              <div className="mt-3 flex items-center gap-3">
                <ProficiencyDots value={current.proficiency} />
                <span className="text-sm text-muted">{["", "Learning", "Comfortable", "Confident", "Strong", "Expert"][current.proficiency]}</span>
              </div>
              <p className="mt-6 font-hand text-xl text-accent-ink">{current.projects.length ? "used in" : "no linked projects yet"}</p>
              <ul className="mt-2 space-y-2">
                {current.projects.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/projects/${p.slug}`} className="group flex items-center justify-between gap-2 rounded-xl border-2 border-line px-4 py-3 font-medium hover:border-fg">
                      {p.title}
                      <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <p className="font-hand text-3xl text-accent-ink">pick a skill ✎</p>
              <p className="mt-2 text-muted">Select any skill to see how well I know it and which projects put it to work.</p>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
