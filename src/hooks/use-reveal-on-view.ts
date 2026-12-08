"use client";

import { useEffect, type RefObject } from "react";

/**
 * Sets `data-revealed` on the element the first time it enters the viewport.
 * Writes the attribute directly (no React re-render) — the CSS in globals.css does the animating.
 */
export function useRevealOnView(
  ref: RefObject<Element | null>,
  { amount = 0.2, rootMargin = "0px 0px -8% 0px", immediate = false } = {},
): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reveal = () => el.setAttribute("data-revealed", "");
    if (immediate || typeof IntersectionObserver === "undefined") {
      // Next frame so the browser paints the "before" state and the transition actually runs.
      const id = requestAnimationFrame(() => requestAnimationFrame(reveal));
      return () => cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          reveal();
          io.disconnect();
        }
      },
      { threshold: amount, rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, amount, rootMargin, immediate]);
}
