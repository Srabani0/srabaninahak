"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

/* ── Store (module-level, persisted) ─────────────────────────────────── */

const KEY = "sp:sound";
const listeners = new Set<() => void>();
let enabled = false;
let loaded = false;

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  enabled = window.localStorage.getItem(KEY) === "on";
}

export const soundStore = {
  get: () => {
    load();
    return enabled;
  },
  set: (next: boolean) => {
    enabled = next;
    window.localStorage.setItem(KEY, next ? "on" : "off");
    listeners.forEach((l) => l());
    if (next) playClick(880); // audible confirmation
  },
  subscribe: (cb: () => void) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
};

export function useSoundEnabled(): boolean {
  return useSyncExternalStore(soundStore.subscribe, soundStore.get, () => false);
}

/* ── Synth (no audio files): a short, soft pencil-tap ────────────────── */

let ctx: AudioContext | null = null;

export function playClick(freq = 620) {
  try {
    ctx ??= new AudioContext();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.55, t + 0.06);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.06, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.09);
  } catch {
    /* audio unavailable — stay silent */
  }
}

/** Global listener: a subtle tap on every button/link click while sound is on. */
export function SoundEffects() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!soundStore.get()) return;
      const el = e.target instanceof Element ? e.target.closest("a, button, [role='button'], [role='option'], summary") : null;
      if (el) playClick(el.getAttribute("aria-pressed") === "true" ? 520 : 640);
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);
  return null;
}

export function SoundToggle({ className }: { className?: string }) {
  const on = useSoundEnabled();
  return (
    <button
      type="button"
      onClick={() => soundStore.set(!on)}
      aria-pressed={on}
      aria-label={on ? "Turn UI sounds off" : "Turn UI sounds on"}
      title={on ? "Sound on" : "Sound off"}
      className={cn("grid size-10 place-items-center rounded-full border border-line transition-colors hover:border-fg", className)}
    >
      {on ? <Volume2 className="size-[18px]" aria-hidden /> : <VolumeX className="size-[18px] text-muted" aria-hidden />}
    </button>
  );
}
