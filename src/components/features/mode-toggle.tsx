"use client";

import { Briefcase, Compass } from "lucide-react";

import { useExperience, type ExperienceMode } from "@/components/animations/experience-provider";
import { cn } from "@/lib/utils";

const MODES: { value: ExperienceMode; label: string; hint: string; Icon: typeof Compass }[] = [
  { value: "explorer", label: "Explorer", hint: "Full animated experience", Icon: Compass },
  { value: "recruiter", label: "Recruiter", hint: "Minimal motion, one-page summary", Icon: Briefcase },
];

/** Explorer ↔ Recruiter segmented switch (persisted by ExperienceProvider). */
export function ModeToggle({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { mode, setMode, hydrated } = useExperience();
  return (
    <div role="radiogroup" aria-label="Viewing mode" className={cn("relative flex rounded-full border-2 border-fg bg-surface p-0.5", className)}>
      {MODES.map(({ value, label, hint, Icon }) => {
        const active = hydrated && mode === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            title={hint}
            onClick={() => setMode(value)}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
              active ? "bg-fg text-bg" : "text-muted hover:text-fg",
            )}
          >
            <Icon className="size-3.5" aria-hidden />
            <span className={cn(compact && "sr-only")}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
