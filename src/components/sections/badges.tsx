import type { Achievement, Venture } from "@/db/schema";
import { cn } from "@/lib/utils";

const levelStyles: Record<Achievement["level"], string> = {
  college: "border-line bg-surface text-fg",
  state: "border-teal/50 bg-teal/10 text-teal",
  national: "border-fg bg-accent text-on-accent",
  international: "border-fg bg-fg text-bg",
};

export function LevelBadge({ level, className }: { level: Achievement["level"]; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em]", levelStyles[level], className)}>
      {level} level
    </span>
  );
}

export const VENTURE_STAGES: Venture["stage"][] = ["idea", "validation", "prototype", "mvp", "launched"];

/** Horizontal stage tracker — filled up to the current stage. */
export function StageTracker({ stage }: { stage: Venture["stage"] }) {
  const current = VENTURE_STAGES.indexOf(stage);
  return (
    <div>
      <ol className="flex items-center gap-1.5" aria-label={`Stage: ${stage}`}>
        {VENTURE_STAGES.map((s, i) => (
          <li key={s} className="flex-1">
            <span className={cn("block h-2 rounded-full", i <= current ? "bg-accent" : "bg-fg/10")} />
            <span className={cn("mt-2 block font-mono text-[10px] uppercase tracking-wider", i === current ? "font-bold text-fg" : "text-muted")}>{s}</span>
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
