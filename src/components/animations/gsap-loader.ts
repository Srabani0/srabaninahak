"use client";

import type { gsap as GsapType } from "gsap";
import type { ScrollTrigger as ScrollTriggerType } from "gsap/ScrollTrigger";

import { getLenis, onLenisChange } from "./smooth-scroll";

export interface GsapBundle {
  gsap: typeof GsapType;
  ScrollTrigger: typeof ScrollTriggerType;
}

let bundlePromise: Promise<GsapBundle> | null = null;

/**
 * Dynamically imports GSAP + ScrollTrigger on first use (keeps ~70 kB out of the initial bundle),
 * registers the plugin once, and keeps ScrollTrigger in sync with Lenis smooth scroll.
 */
export function loadGsap(): Promise<GsapBundle> {
  bundlePromise ??= Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([g, st]) => {
    const { gsap } = g;
    const { ScrollTrigger } = st;
    gsap.registerPlugin(ScrollTrigger);

    let unbind: (() => void) | null = null;
    const bind = (lenis: ReturnType<typeof getLenis>) => {
      unbind?.();
      unbind = lenis ? lenis.on("scroll", ScrollTrigger.update) : null;
      ScrollTrigger.refresh();
    };
    bind(getLenis());
    onLenisChange(bind);

    return { gsap, ScrollTrigger };
  });
  return bundlePromise;
}
