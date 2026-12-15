"use client";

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
  const offset = useRef({ x: 0, y: 0 });

  const move = (x: number, y: number) => {
    offset.current = { x, y };
    if (ref.current) ref.current.style.transform = x || y ? `translate3d(${x}px, ${y}px, 0)` : "";
  };

  return (
    <div
      ref={ref}
      // The slight overshoot in the curve gives the springy settle.
      className={cn("inline-block transition-transform duration-500 ease-[cubic-bezier(0.2,1.5,0.4,1)]", className)}
      onPointerMove={(e) => {
        if (!active || !ref.current) return;
        // Measure from the resting position, not from where the pull has already moved it.
        const r = ref.current.getBoundingClientRect();
        const { x, y } = offset.current;
        move((e.clientX - (r.left - x + r.width / 2)) * strength, (e.clientY - (r.top - y + r.height / 2)) * strength);
      }}
      onPointerLeave={() => move(0, 0)}
    >
      {children}
    </div>
  );
}
