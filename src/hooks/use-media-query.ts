"use client";

import { useSyncExternalStore } from "react";

/** SSR-safe media query hook (false on the server). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", cb);
      return () => mql.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Fine pointer + hover — i.e. a mouse/trackpad, not touch. */
export const useHasFinePointer = () => useMediaQuery("(hover: hover) and (pointer: fine)");
