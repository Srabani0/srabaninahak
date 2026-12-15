"use client";

import { useRef } from "react";

import { useRevealOnView } from "@/hooks/use-reveal-on-view";
import { cn } from "@/lib/utils";

interface SketchToSolidProps {
  children: React.ReactNode;
  /** Handwritten annotation above the element, e.g. "v0.1 — hero idea". */
  note?: string;
  className?: string;
}

/* A hand-drawn outline in a 100×100 box, stretched to the element (non-scaling stroke). */
const OUTLINE = "M2 3 C 30 1.5, 70 2.5, 98 2 C 98.8 30, 97.6 70, 98.2 97.5 C 70 98.6, 30 97.4, 2.4 98 C 1.4 70, 2.6 30, 2 3";

/**
 * THE signature effect. When the element first scrolls into view a pencil outline traces around it
 * while the finished UI goes from greyscale to full colour; then the pencil line fades.
 *
 * The finished content is always rendered and visible. The sketch is a short decoration on top that
 * ends on its own, so slow or missing JavaScript can never leave an empty wireframe behind.
 * Styles: [data-sketch] in globals.css (only active when html[data-motion="on"]).
 */
export function SketchToSolid({ children, note, className }: SketchToSolidProps) {
  const ref = useRef<HTMLDivElement>(null);
  useRevealOnView(ref, { amount: 0.15 });

  return (
    <div ref={ref} data-sketch="" className={cn("relative", className)}>
      {note && (
        <p aria-hidden className="sketch-note pointer-events-none absolute -top-9 left-2 z-10 flex items-center gap-2 font-hand text-xl text-accent-ink">
          <svg viewBox="0 0 30 20" className="h-4 w-6 rotate-12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M2 4 C 10 16, 18 17, 27 14 M21 9 L 27 14 L 21 18" />
          </svg>
          {note}
        </p>
      )}
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="sketch-outline pointer-events-none absolute inset-0 z-10 h-full w-full text-fg/70" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <path d={OUTLINE} vectorEffect="non-scaling-stroke" pathLength={1} />
      </svg>
      <div className="sketch-content h-full">{children}</div>
    </div>
  );
}
