import { Trophy } from "lucide-react";

import type { Achievement, Venture } from "@/db/schema";
import { LEVEL_LABEL, OUTCOME_LABEL } from "@/lib/achievements";
import { cn } from "@/lib/utils";
import type { AchievementOutcome } from "@/types/content";

/*
 * Badge strength follows what actually happened, not just the stage:
 *   Winner (solid accent) > Finalist / Selected (solid teal) > Organiser (ink outline)
 *   > Participant (outline) > Applied (dashed, muted).
 * The level badge is a quiet outline everywhere; an application never gets a loud badge.
 * `tone="dark"` is for the inverted (ink-background) home section — every pairing there
 * keeps ≥ 4.5:1 contrast.
 */
type Tone = "light" | "dark";

const base = "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]";

const outcomeStyles: Record<Tone, Record<AchievementOutcome, string>> = {
  light: {
    winner: "border-fg bg-accent text-on-accent",
    runner_up: "border-fg bg-teal text-bg",
    finalist: "border-fg bg-teal text-bg",
    selected: "border-fg bg-teal text-bg",
    organizer: "border-fg bg-surface text-fg",
    participant: "border-line bg-surface text-fg",
    applicant: "border-dashed border-fg/40 bg-transparent text-muted",
  },
  dark: {
    winner: "border-bg bg-accent text-on-accent",
    runner_up: "border-bg/60 bg-bg text-fg",
    finalist: "border-bg/60 bg-bg text-fg",
    selected: "border-bg/60 bg-bg text-fg",
    organizer: "border-bg/70 text-bg",
    participant: "border-bg/50 text-bg",
    applicant: "border-dashed border-bg/50 text-bg/85",
  },
};

export function OutcomeBadge({ outcome, tone = "light", className }: { outcome: AchievementOutcome; tone?: Tone; className?: string }) {
  return (
    <span className={cn(base, outcomeStyles[tone][outcome], className)}>
      {outcome === "winner" && <Trophy className="size-3" aria-hidden />}
      {OUTCOME_LABEL[outcome]}
    </span>
  );
}

export function LevelBadge({ level, tone = "light", muted, className }: { level: Achievement["level"]; tone?: Tone; muted?: boolean; className?: string }) {
  const style =
    tone === "dark"
      ? "border-bg/50 text-bg"
      : level === "national" || level === "international"
        ? "border-fg text-fg"
        : level === "state"
          ? "border-teal text-teal"
          : "border-line text-fg";
  return <span className={cn(base, "bg-transparent", style, muted && "border-dashed opacity-80", className)}>{LEVEL_LABEL[level]}</span>;
}

/** Outcome + level, always in the same order and always on one wrapping line. */
export function AchievementBadges({
  outcome,
  level,
  tone = "light",
  className,
}: {
  outcome: AchievementOutcome;
  level: Achievement["level"];
  tone?: Tone;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
      <OutcomeBadge outcome={outcome} tone={tone} />
      <LevelBadge level={level} tone={tone} muted={outcome === "applicant"} />
    </span>
  );
}

export const VENTURE_STAGES: Venture["stage"][] = ["idea", "validation", "prototype", "mvp", "launched"];

/** Horizontal stage tracker — filled up to the current stage. */
export function StageTracker({ stage }: { stage: Venture["stage"] }) {
  const current = VENTURE_STAGES.indexOf(stage);
  return (
    <div>
      <ol className="flex items-start gap-1.5" aria-label={`Stage: ${stage}`}>
        {VENTURE_STAGES.map((s, i) => (
          <li key={s} className="flex-1" aria-current={i === current ? "step" : undefined}>
            <span className={cn("block h-2 rounded-full", i <= current ? "bg-accent" : "bg-fg/10", i === current && "outline-2 outline-offset-2 outline-fg")} />
            <span className={cn("mt-2 block font-mono text-[11px] uppercase tracking-wider", i === current ? "font-bold text-fg" : "text-muted")}>{s}</span>
            {i === current && <span className="block font-hand text-lg leading-tight text-accent-ink">we&apos;re here</span>}
          </li>
        ))}
      </ol>
      {stage === "paused" && <p className="mt-2 font-hand text-xl text-muted">currently paused</p>}
    </div>
  );
}

/** Five hand-drawn dots for skill proficiency. */
export function ProficiencyDots({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-1", className)} role="img" aria-label={`Proficiency ${value} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 12 12" className="size-2.5" aria-hidden>
          <path d="M6 1.2 C 9 1, 11 3.2, 10.8 6 C 10.6 9.2, 8 11, 5.6 10.8 C 2.6 10.5, 1 8.4, 1.2 5.6 C 1.4 3, 3.4 1.3, 6 1.2Z" className={i < value ? "fill-accent stroke-fg" : "fill-none stroke-fg/40"} strokeWidth="1.2" />
        </svg>
      ))}
    </span>
  );
}
