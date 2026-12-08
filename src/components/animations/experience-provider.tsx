"use client";

import { domAnimation, LazyMotion, MotionConfig } from "framer-motion";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";

/**
 * Global "how much motion?" state.
 *
 *  - `prefersReducedMotion`: the OS setting (live-updating).
 *  - `mode`: "explorer" (full animated experience) or "recruiter" (minimal motion, condensed);
 *    persisted in localStorage. The toggle UI arrives in Phase 5.
 *  - `motionEnabled`: the single flag every animation primitive checks.
 *
 * Also mounts LazyMotion (only the DOM-animation feature bundle) so primitives use the light `m.*`
 * components, and MotionConfig so Framer Motion itself honours reduced motion.
 */
export type ExperienceMode = "explorer" | "recruiter";

interface ExperienceContextValue {
  mode: ExperienceMode;
  setMode: (mode: ExperienceMode) => void;
  prefersReducedMotion: boolean;
  motionEnabled: boolean;
  /** True once on the client — lets primitives render a static SSR fallback first. */
  hydrated: boolean;
}

const STORAGE_KEY = "sp:experience-mode";
const ExperienceContext = createContext<ExperienceContextValue | null>(null);

const reducedQuery = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const mql = window.matchMedia(reducedQuery);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}
const noopSubscribe = () => () => {};

export function ExperienceProvider({ children }: { children: React.ReactNode }) {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(reducedQuery).matches,
    () => false,
  );
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [mode, setModeState] = useState<ExperienceMode>("explorer");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "recruiter" || stored === "explorer") setModeState(stored);
  }, []);

  const setMode = useCallback((next: ExperienceMode) => {
    setModeState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  // Expose to CSS: html[data-mode="recruiter"] / html[data-motion="off"].
  const motionEnabled = hydrated && !prefersReducedMotion && mode === "explorer";
  useEffect(() => {
    if (!hydrated) return; // the boot script already set the correct pre-hydration values
    document.documentElement.dataset.mode = mode;
    document.documentElement.dataset.motion = motionEnabled ? "on" : "off";
  }, [mode, motionEnabled, hydrated]);

  const value = useMemo(
    () => ({ mode, setMode, prefersReducedMotion, motionEnabled, hydrated }),
    [mode, setMode, prefersReducedMotion, motionEnabled, hydrated],
  );

  return (
    <ExperienceContext.Provider value={value}>
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion={motionEnabled ? "never" : "always"}>{children}</MotionConfig>
      </LazyMotion>
    </ExperienceContext.Provider>
  );
}

export function useExperience(): ExperienceContextValue {
  const ctx = useContext(ExperienceContext);
  if (!ctx) {
    // Safe default outside the provider (e.g. admin): no motion.
    return { mode: "explorer", setMode: () => undefined, prefersReducedMotion: true, motionEnabled: false, hydrated: true };
  }
  return ctx;
}

/** Shorthand used by every animation primitive. */
export function useMotionEnabled(): boolean {
  return useExperience().motionEnabled;
}
