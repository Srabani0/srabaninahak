"use client";

import { m, useScroll, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";

import { cn } from "@/lib/utils";
import { useMotionEnabled } from "./experience-provider";

type SketchVariant = "box" | "image" | "text";

interface SketchToSolidProps {
  children: React.ReactNode;
  /** Handwritten annotation shown above the sketch, e.g. "v0.1 — hero idea". */
  note?: string;
  /** What the wireframe placeholder looks like before it's inked in. */
  variant?: SketchVariant;
  className?: string;
  /** Corner radius of the finished element (keeps the ink clip aligned). */
  radius?: string;
}

/* Wireframe strokes in a 100×100 box, stretched to the element (non-scaling strokes). */
const OUTLINE = "M2 3 C 30 1.5, 70 2.5, 98 2 C 98.8 30, 97.6 70, 98.2 97.5 C 70 98.6, 30 97.4, 2.4 98 C 1.4 70, 2.6 30, 2 3";
const INNER: Record<SketchVariant, string[]> = {
  box: [],
  image: ["M4 5 L 96 95", "M96 5 L 4 95"],
  text: ["M8 22 C 30 20, 60 23, 80 21", "M8 40 C 35 38, 70 41, 92 39", "M8 58 C 30 57, 50 59, 66 57"],
};

/**
 * THE signature effect. As the element scrolls into view:
 *   0 → 35%  a hand-drawn wireframe of the box draws itself (pencil phase)
 *  35 → 90%  the finished UI is "inked" in left-to-right, desaturated → full colour, blurred → sharp
 *  85 →100%  the pencil lines fade away, leaving only the polished element
 * Scroll-linked (scrubs both ways). With motion off it simply renders the finished children.
 */
export function SketchToSolid({ children, note, variant = "box", className, radius = "1.5rem" }: SketchToSolidProps) {
  const enabled = useMotionEnabled();
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.95", "start 0.3"] });
  // A light spring smooths out wheel steps without feeling laggy.
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.35 });

  const drawn = useTransform(progress, [0, 0.35], [0, 1]);
  const inkEdge = useTransform(progress, [0.35, 0.9], [100, 0]);
  const clipPath = useTransform(inkEdge, (v) => `inset(0 ${v}% 0 0 round ${radius})`);
  const filter = useTransform(progress, [0.35, 0.9], ["grayscale(1) blur(5px)", "grayscale(0) blur(0px)"]);
  const sketchOpacity = useTransform(progress, [0.85, 1], [1, 0]);
  const noteOpacity = useTransform(progress, [0, 0.15, 0.85, 1], [0, 1, 1, 0]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      {enabled && note && (
        <m.p
          aria-hidden
          style={{ opacity: noteOpacity }}
          className="pointer-events-none absolute -top-9 left-2 z-10 flex items-center gap-2 font-hand text-xl text-accent-ink"
        >
          <svg viewBox="0 0 30 20" className="h-4 w-6 rotate-12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M2 4 C 10 16, 18 17, 27 14 M21 9 L 27 14 L 21 18" />
          </svg>
          {note}
        </m.p>
      )}

      {enabled && (
        <m.svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ opacity: sketchOpacity }}
          className="pointer-events-none absolute inset-0 z-10 h-full w-full text-fg/70"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
        >
          {[OUTLINE, ...INNER[variant]].map((d, i) => (
            <m.path key={i} d={d} vectorEffect="non-scaling-stroke" strokeDasharray={i === 0 ? undefined : "6 7"} style={{ pathLength: drawn }} />
          ))}
        </m.svg>
      )}

      <m.div style={enabled ? { clipPath, filter } : undefined}>{children}</m.div>
    </div>
  );
}
