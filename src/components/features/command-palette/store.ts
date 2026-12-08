"use client";

import { useSyncExternalStore } from "react";

/** Tiny global open/close store so anything (navbar button, hotkey) can open the palette. */
let open = false;
const listeners = new Set<() => void>();

export const paletteStore = {
  isOpen: () => open,
  set(next: boolean) {
    open = next;
    listeners.forEach((l) => l());
  },
  subscribe(cb: () => void) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
};

export function usePaletteOpen(): boolean {
  return useSyncExternalStore(paletteStore.subscribe, paletteStore.isOpen, () => false);
}
