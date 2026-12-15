"use client";

import { useEffect, useRef } from "react";

/**
 * Reading progress drawn as a graphite pencil line along the bottom edge of the sticky navbar,
 * with a little pencil riding the tip. Writes styles directly (no re-render per scroll) and
 * measures the page only once the visitor scrolls.
 */
export function ScrollProgress() {
  const lineRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (lineRef.current) lineRef.current.style.transform = `scaleX(${p})`;
      if (tipRef.current) {
        // The tip (27px past its anchor) stops at the edge, so it never widens the page.
        tipRef.current.style.left = `min(${p * 100}%, 100% - 27px)`;
        tipRef.current.style.opacity = p > 0.005 && p < 0.998 ? "1" : "0";
      }
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-[3px] h-[3px]">
      <div
        ref={lineRef}
        className="h-full origin-left"
        style={{
          transform: "scaleX(0)",
          backgroundImage: "repeating-linear-gradient(90deg, var(--fg) 0 7px, color-mix(in oklab, var(--fg) 70%, transparent) 7px 9px)",
          opacity: 0.85,
        }}
      />
      <svg ref={tipRef} viewBox="0 0 28 10" className="absolute -top-[4px] h-[11px] w-[30px] -translate-x-[3px] transition-opacity" style={{ left: 0, opacity: 0 }}>
        <path d="M0 5 L6 2 L6 8 Z" fill="var(--fg)" />
        <rect x="6" y="2" width="16" height="6" fill="var(--accent)" stroke="var(--fg)" strokeWidth="1" />
        <rect x="22" y="2" width="5" height="6" rx="1" fill="#f9a8d4" stroke="var(--fg)" strokeWidth="1" />
      </svg>
    </div>
  );
}
