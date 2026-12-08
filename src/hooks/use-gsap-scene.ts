"use client";

import { useEffect, type RefObject } from "react";

import { useMotionEnabled } from "@/components/animations/experience-provider";
import { loadGsap, type GsapBundle } from "@/components/animations/gsap-loader";

/**
 * Runs a GSAP/ScrollTrigger scene scoped to `scope`, only when motion is enabled.
 * Everything created inside `setup` is reverted automatically on unmount / when motion turns off
 * (gsap.context), so components never leak ScrollTriggers between route changes.
 */
export function useGsapScene(
  scope: RefObject<HTMLElement | null>,
  setup: (bundle: GsapBundle, root: HTMLElement) => void | (() => void),
  deps: readonly unknown[] = [],
): void {
  const enabled = useMotionEnabled();

  useEffect(() => {
    const root = scope.current;
    if (!enabled || !root) return;
    let cancelled = false;
    let revert: (() => void) | undefined;

    void loadGsap().then((bundle) => {
      if (cancelled) return;
      let cleanup: void | (() => void);
      const ctx = bundle.gsap.context(() => {
        cleanup = setup(bundle, root);
      }, root);
      revert = () => {
        cleanup?.();
        ctx.revert();
      };
    });

    return () => {
      cancelled = true;
      revert?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- caller controls re-runs via deps
  }, [enabled, scope, ...deps]);
}
