"use client";

import { m, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useState } from "react";

import { useHasFinePointer } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { useMotionEnabled } from "./experience-provider";

interface CursorState {
  label: string | null;
  hover: boolean;
  hidden: boolean;
  down: boolean;
}

const INTERACTIVE = "a, button, [role='button'], label, summary, [data-cursor]";
const TEXT_FIELD = "input, textarea, select, [contenteditable='true']";

/**
 * Dot + trailing ring. Add `data-cursor="View"` (or Drag/Copy/Open…) to any element to morph the
 * ring into a labelled pill on hover. Mouse/trackpad only; disabled for touch, reduced motion and
 * recruiter mode. Over text fields it hides so the native I-beam shows.
 */
export function CustomCursor() {
  const enabled = useMotionEnabled();
  const finePointer = useHasFinePointer();
  const active = enabled && finePointer;

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const ringX = useSpring(x, { stiffness: 420, damping: 34, mass: 0.5 });
  const ringY = useSpring(y, { stiffness: 420, damping: 34, mass: 0.5 });
  const [state, setState] = useState<CursorState>({ label: null, hover: false, hidden: true, down: false });

  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    root.classList.add("has-custom-cursor");

    const update = (patch: Partial<CursorState>) =>
      setState((prev) => {
        const next = { ...prev, ...patch };
        return next.label === prev.label && next.hover === prev.hover && next.hidden === prev.hidden && next.down === prev.down
          ? prev
          : next;
      });

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX);
      y.set(e.clientY);
      const target = e.target instanceof Element ? e.target : null;
      const inField = Boolean(target?.closest(TEXT_FIELD));
      const labelled = target?.closest<HTMLElement>("[data-cursor]");
      update({
        hidden: inField,
        label: labelled?.dataset.cursor || null,
        hover: Boolean(target?.closest(INTERACTIVE)),
      });
    };
    const onDown = () => update({ down: true });
    const onUp = () => update({ down: false });
    const onLeave = () => update({ hidden: true });

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    root.addEventListener("pointerleave", onLeave);
    return () => {
      root.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, [active, x, y]);

  if (!active) return null;
  const { label, hover, hidden, down } = state;

  return (
    <div aria-hidden className={cn("pointer-events-none fixed inset-0 z-[100] transition-opacity duration-200", hidden && "opacity-0")}>
      {/* Ring / label pill (springs behind the pointer). */}
      <m.div className="absolute left-0 top-0" style={{ x: ringX, y: ringY }}>
        <div
          className={cn(
            "flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-fg transition-[width,height,padding,background-color,border-color,scale] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
            label
              ? "h-11 w-auto min-w-11 border-fg bg-fg px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-bg"
              : hover
                ? "size-14 border-accent bg-accent/15"
                : "size-9",
            down && "scale-90",
          )}
        >
          {label}
        </div>
      </m.div>
      {/* Dot (exactly on the pointer). */}
      <m.div className="absolute left-0 top-0" style={{ x, y }}>
        <div className={cn("size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent transition-transform duration-200", (label || hover) && "scale-0")} />
      </m.div>
    </div>
  );
}
