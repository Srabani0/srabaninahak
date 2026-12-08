"use client";

import "lenis/dist/lenis.css";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { useMotionEnabled } from "./experience-provider";

/**
 * Lenis smooth scrolling (explorer mode only — native scroll under reduced motion / recruiter mode).
 * The instance is published on a module-level ref so lazily-loaded GSAP scenes can sync
 * ScrollTrigger with it (see `gsap-loader.ts`).
 */
let lenisInstance: Lenis | null = null;
const listeners = new Set<(lenis: Lenis | null) => void>();

export function getLenis(): Lenis | null {
  return lenisInstance;
}
export function onLenisChange(cb: (lenis: Lenis | null) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function SmoothScroll() {
  const enabled = useMotionEnabled();
  const pathname = usePathname();

  useEffect(() => {
    if (!enabled) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.1, wheelMultiplier: 1, anchors: true });
    lenisInstance = lenis;
    listeners.forEach((cb) => cb(lenis));
    return () => {
      lenis.destroy();
      lenisInstance = null;
      listeners.forEach((cb) => cb(null));
    };
  }, [enabled]);

  // New route → start at the top (Lenis otherwise keeps its own scroll position).
  useEffect(() => {
    lenisInstance?.scrollTo(0, { immediate: true });
  }, [pathname]);

  return null;
}
