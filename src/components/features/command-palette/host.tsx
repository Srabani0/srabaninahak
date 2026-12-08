"use client";

import { Command } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";
import { paletteStore, usePaletteOpen } from "./store";

// The palette UI is only downloaded the first time it opens.
const CommandPalette = dynamic(() => import("./palette").then((m) => m.CommandPalette), { ssr: false });

/** Mounts the global Ctrl/⌘+K hotkey and (lazily) the palette itself. */
export function CommandPaletteHost() {
  const open = usePaletteOpen();
  const [everOpened, setEverOpened] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        paletteStore.set(!paletteStore.isOpen());
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) setEverOpened(true);
  }, [open]);

  return everOpened ? <CommandPalette open={open} onClose={() => paletteStore.set(false)} /> : null;
}

const noop = () => () => {};

/** Navbar trigger showing the right shortcut for the platform. */
export function CommandPaletteTrigger({ className }: { className?: string }) {
  const isMac = useSyncExternalStore(noop, () => /Mac|iPhone|iPad/.test(navigator.platform), () => false);
  return (
    <button
      type="button"
      onClick={() => paletteStore.set(true)}
      aria-label="Open command palette"
      aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}
      className={cn("flex h-10 items-center gap-2 rounded-full border border-line px-3 text-sm text-muted transition-colors hover:border-fg hover:text-fg", className)}
    >
      <Command className="size-4" aria-hidden />
      <kbd className="hidden font-mono text-[11px] lg:inline">{isMac ? "⌘K" : "Ctrl K"}</kbd>
    </button>
  );
}
