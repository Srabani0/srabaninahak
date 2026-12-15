"use client";

import { AnimatePresence, domMax, m } from "framer-motion";
import { Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { MotionScope } from "@/components/animations/motion-scope";
import { EmptyState } from "@/components/sections/page-header";
import { ProjectCard, projectYear, type ProjectCardData } from "@/components/sections/project-card";
import { cn } from "@/lib/utils";
import { PROJECT_TYPES } from "@/types/content";

interface Filters {
  category: string;
  tech: string;
  year: string;
  q: string;
}
const EMPTY: Filters = { category: "", tech: "", year: "", q: "" };

/**
 * Client-side filtering (category, tech, year) + search, with Framer layout animations so cards
 * glide into their new positions. Filters are mirrored to the URL (?category=…) so results are
 * shareable, without making the page dynamic.
 */
export function ProjectsExplorer({ projects }: { projects: ProjectCardData[] }) {
  const [filters, setFilters] = useState<Filters>(EMPTY);

  // Read initial filters from the URL once on mount.
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    setFilters({ category: sp.get("category") ?? "", tech: sp.get("tech") ?? "", year: sp.get("year") ?? "", q: sp.get("q") ?? "" });
  }, []);

  useEffect(() => {
    const sp = new URLSearchParams();
    (Object.keys(filters) as (keyof Filters)[]).forEach((k) => filters[k] && sp.set(k, filters[k]));
    const qs = sp.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [filters]);

  const options = useMemo(() => {
    const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))].sort();
    return {
      // Product · Client · QA · Event · Practice, showing only types that exist.
      categories: [...PROJECT_TYPES.filter((t) => projects.some((p) => p.category === t)), ...uniq(projects.map((p) => p.category)).filter((c) => !(PROJECT_TYPES as readonly string[]).includes(c))],
      techs: uniq(projects.flatMap((p) => p.techStack)),
      years: uniq(projects.map(projectYear)).reverse(),
    };
  }, [projects]);

  const results = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return projects.filter(
      (p) =>
        (!filters.category || p.category === filters.category) &&
        (!filters.tech || p.techStack.includes(filters.tech)) &&
        (!filters.year || projectYear(p) === filters.year) &&
        (!q || [p.title, p.summary, p.category, ...p.techStack].join(" ").toLowerCase().includes(q)),
    );
  }, [projects, filters]);

  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));
  const active = Object.values(filters).some(Boolean);

  return (
    <MotionScope features={domMax}>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div role="group" aria-label="Filter by project type" className="flex flex-wrap gap-2">
          {["", ...options.categories].map((c) => (
            <button
              key={c || "all"}
              type="button"
              aria-pressed={filters.category === c}
              onClick={() => set({ category: c })}
              className={cn(
                "rounded-full border-2 px-4 py-2 text-sm font-medium transition-colors",
                filters.category === c ? "border-fg bg-fg text-bg" : "border-line hover:border-fg",
              )}
            >
              {c || "All"}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="relative">
            <span className="sr-only">Search projects</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={filters.q}
              onChange={(e) => set({ q: e.target.value })}
              placeholder="Search…"
              className="h-11 w-56 rounded-full border-2 border-line bg-surface pl-10 pr-4 text-sm outline-none focus-visible:border-fg"
            />
          </label>
          {options.techs.length > 1 && <Select label="Tech" value={filters.tech} onChange={(tech) => set({ tech })} options={options.techs} />}
          {options.years.length > 1 && <Select label="Year" value={filters.year} onChange={(year) => set({ year })} options={options.years} />}
          {active && (
            <button type="button" onClick={() => setFilters(EMPTY)} className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm text-muted hover:text-fg">
              <X className="size-4" aria-hidden /> Clear
            </button>
          )}
        </div>
      </div>

      <p className="mt-8 font-mono text-xs text-muted" aria-live="polite">
        {results.length} {results.length === 1 ? "project" : "projects"}
      </p>

      {results.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="nothing sketched here yet" message="Try a different filter or clear the search." />
        </div>
      ) : (
        <>
          <h2 className="sr-only">Project list</h2>
          <m.ul layout className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {results.map((p) => (
                <m.li
                  key={p.slug}
                  layout
                  initial={{ opacity: 0, scale: 0.92, rotate: -2 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.9, rotate: 2 }}
                  transition={{ type: "spring", stiffness: 260, damping: 28 }}
                >
                  <ProjectCard project={p} />
                </m.li>
              ))}
            </AnimatePresence>
          </m.ul>
        </>
      )}
    </MotionScope>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="relative">
      <span className="sr-only">Filter by {label.toLowerCase()}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn("h-11 appearance-none rounded-full border-2 bg-surface pl-4 pr-9 text-sm outline-none focus-visible:border-fg", value ? "border-fg" : "border-line")}
      >
        <option value="">{label}: any</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <span aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs">▾</span>
    </label>
  );
}
