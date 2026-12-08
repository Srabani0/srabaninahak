"use client";

import { useRef } from "react";

import { useRevealOnView } from "@/hooks/use-reveal-on-view";
import { cn } from "@/lib/utils";

export interface DrawSVGProps extends Omit<React.SVGProps<SVGSVGElement>, "ref"> {
  /** SVG path `d` strings, drawn in order. */
  paths: string[];
  viewBox: string;
  strokeWidth?: number;
  /** Seconds. */
  delay?: number;
  duration?: number;
  stagger?: number;
  immediate?: boolean;
  /** Keep stroke width constant when the SVG is stretched (preserveAspectRatio="none"). */
  nonScaling?: boolean;
}

/**
 * Hand-drawn strokes that draw themselves (stroke-dashoffset) when scrolled into view.
 * Uses pathLength="1" so any path animates with the same CSS regardless of its real length.
 * Decorative by default (aria-hidden).
 */
export function DrawSVG({
  paths,
  viewBox,
  strokeWidth = 3,
  delay = 0,
  duration = 1.1,
  stagger = 0.18,
  immediate,
  nonScaling,
  className,
  style,
  ...rest
}: DrawSVGProps) {
  const ref = useRef<SVGSVGElement>(null);
  useRevealOnView(ref, { immediate, amount: 0.4 });
  return (
    <svg
      ref={ref}
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
      data-draw=""
      className={cn("overflow-visible", className)}
      style={{ "--draw-delay": `${delay}s`, "--draw-duration": `${duration}s`, "--draw-stagger": `${stagger}s`, ...style } as React.CSSProperties}
      {...rest}
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          vectorEffect={nonScaling ? "non-scaling-stroke" : undefined}
          style={{ "--i": i } as React.CSSProperties}
        />
      ))}
    </svg>
  );
}

/* ── Ready-made sketch marks ─────────────────────────────────────────────── */

type MarkProps = Omit<DrawSVGProps, "paths" | "viewBox">;

/** Wobbly underline — stretch it under any word. */
export function SketchUnderline({ className, ...props }: MarkProps) {
  return (
    <DrawSVG
      viewBox="0 0 300 20"
      preserveAspectRatio="none"
      nonScaling
      paths={["M3 13 C 60 5, 120 7, 170 9 S 260 12, 297 6", "M40 17 C 110 12, 190 14, 280 11"]}
      className={cn("pointer-events-none absolute -bottom-2 left-0 h-3 w-full text-accent", className)}
      {...props}
    />
  );
}

/** Loose hand-drawn ellipse around a word. */
export function SketchCircle({ className, ...props }: MarkProps) {
  return (
    <DrawSVG
      viewBox="0 0 200 90"
      preserveAspectRatio="none"
      nonScaling
      paths={["M110 6 C 40 2, 4 30, 10 52 C 18 82, 120 92, 178 70 C 206 58, 198 18, 140 8 C 120 5, 96 6, 84 10"]}
      duration={1.4}
      className={cn("pointer-events-none absolute -inset-x-3 -inset-y-2 text-accent", className)}
      {...props}
    />
  );
}

/** Curvy arrow pointing right/down; rotate with className. */
export function SketchArrow({ className, ...props }: MarkProps) {
  return (
    <DrawSVG
      viewBox="0 0 120 80"
      paths={["M6 12 C 30 60, 70 72, 108 58", "M92 46 L 109 58 L 90 69"]}
      className={cn("h-16 w-24 text-accent", className)}
      {...props}
    />
  );
}

/** Little starburst for emphasis. */
export function SketchSpark({ className, ...props }: MarkProps) {
  return (
    <DrawSVG
      viewBox="0 0 40 40"
      paths={["M20 3 V 13", "M20 27 V 37", "M3 20 H 13", "M27 20 H 37", "M8 8 L 14 14", "M26 26 L 32 32", "M32 8 L 26 14", "M8 32 L 14 26"]}
      stagger={0.05}
      duration={0.5}
      strokeWidth={2.5}
      className={cn("size-8 text-accent", className)}
      {...props}
    />
  );
}
