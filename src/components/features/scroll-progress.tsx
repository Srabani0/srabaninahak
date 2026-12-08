"use client";

import { m, useScroll, useSpring, useTransform } from "framer-motion";

import { useMotionEnabled } from "@/components/animations/experience-provider";

/**
 * Reading progress drawn as a graphite pencil line along the bottom edge of the sticky navbar,
 * with a little pencil riding the tip.
 */
export function ScrollProgress() {
  const enabled = useMotionEnabled();
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 200, damping: 40, mass: 0.3 });
  const progress = enabled ? smooth : scrollYProgress;
  const tipLeft = useTransform(progress, (v) => `${v * 100}%`);
  const tipOpacity = useTransform(progress, [0, 0.01, 0.995, 1], [0, 1, 1, 0]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-[3px] h-[3px]">
      <m.div
        className="h-full origin-left"
        style={{
          scaleX: progress,
          backgroundImage: "repeating-linear-gradient(90deg, var(--fg) 0 7px, color-mix(in oklab, var(--fg) 70%, transparent) 7px 9px)",
          opacity: 0.85,
        }}
      />
      <m.svg viewBox="0 0 28 10" className="absolute -top-[4px] h-[11px] w-[30px] -translate-x-[3px]" style={{ left: tipLeft, opacity: tipOpacity }}>
        <path d="M0 5 L6 2 L6 8 Z" fill="var(--fg)" />
        <rect x="6" y="2" width="16" height="6" fill="var(--accent)" stroke="var(--fg)" strokeWidth="1" />
        <rect x="22" y="2" width="5" height="6" rx="1" fill="#f9a8d4" stroke="var(--fg)" strokeWidth="1" />
      </m.svg>
    </div>
  );
}
