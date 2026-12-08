import { Reveal } from "@/components/animations/reveal";
import { cn } from "@/lib/utils";
import type { Milestone } from "@/types/content";

/** Milestone timeline: done = inked check, upcoming = dashed pencil circle. */
export function Milestones({ items }: { items: Milestone[] }) {
  return (
    <ol className="relative space-y-8 border-l-2 border-fg/20 pl-8">
      {items.map((m, i) => (
        <Reveal as="li" key={`${m.date}-${m.title}`} delay={i * 0.06} className="relative">
          <span
            aria-hidden
            className={cn(
              "absolute -left-[45px] top-0.5 grid size-7 place-items-center rounded-full border-2 text-xs font-bold",
              m.done ? "border-fg bg-accent text-on-accent" : "border-dashed border-fg/50 bg-bg text-muted",
            )}
          >
            {m.done ? "✓" : ""}
          </span>
          <p className="font-mono text-xs uppercase tracking-wider text-muted">
            {m.date} {!m.done && <span className="font-hand text-base normal-case tracking-normal text-accent-ink">— up next</span>}
          </p>
          <p className="mt-1 text-lg font-semibold">{m.title}</p>
          {m.description && <p className="text-muted">{m.description}</p>}
          <span className="sr-only">{m.done ? "(completed)" : "(planned)"}</span>
        </Reveal>
      ))}
    </ol>
  );
}
