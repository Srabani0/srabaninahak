"use client";

import { useRef } from "react";

import { useRevealOnView } from "@/hooks/use-reveal-on-view";

type RevealTag = "div" | "section" | "article" | "li" | "span" | "p" | "header" | "figure";

interface RevealProps extends React.HTMLAttributes<HTMLElement> {
  as?: RevealTag;
  /** Seconds. */
  delay?: number;
  /** Start offset in px (fallback to a fade when motion is off). */
  y?: number;
  blur?: number;
  /** Reveal on mount instead of on scroll (above-the-fold content). */
  immediate?: boolean;
  amount?: number;
}

/** Fades + lifts its children in when scrolled into view. CSS-driven; see [data-reveal] in globals.css. */
export function Reveal({ as: Tag = "div", delay = 0, y = 28, blur = 0, immediate, amount, style, children, ...rest }: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  useRevealOnView(ref, { immediate, amount });
  return (
    <Tag
      // Polymorphic tag: the ref points at whichever element is rendered.
      ref={ref as React.RefObject<never>}
      data-reveal=""
      style={{ "--reveal-delay": `${delay}s`, "--reveal-y": `${y}px`, "--reveal-blur": `${blur}px`, ...style } as React.CSSProperties}
      {...rest}
    >
      {children}
    </Tag>
  );
}
