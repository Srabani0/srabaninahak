"use client";

import { m, useMotionValue, useSpring } from "framer-motion";
import { useRef } from "react";

import { useHasFinePointer } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { useMotionEnabled } from "./experience-provider";

interface MagneticProps {
  children: React.ReactNode;
  /** 0–1: fraction of the pointer's offset from centre the element follows. */
  strength?: number;
  className?: string;
}

/** Element gently pulled toward the pointer while hovered (mouse only, motion on). */
export function Magnetic({ children, strength = 0.35, className }: MagneticProps) {
  const enabled = useMotionEnabled();
  const finePointer = useHasFinePointer();
  const active = enabled && finePointer;
  const ref = useRef<HTMLDivElement>(null);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const spring = { stiffness: 220, damping: 14, mass: 0.35 };
  const sx = useSpring(x, spring);
  const sy = useSpring(y, spring);

  return (
    <m.div
      ref={ref}
      className={cn("inline-block will-change-transform", className)}
      style={active ? { x: sx, y: sy } : undefined}
      onPointerMove={(e) => {
        if (!active || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </m.div>
  );
}
