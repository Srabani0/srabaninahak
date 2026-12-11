"use client";

import { animate } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { useMotionEnabled } from "./experience-provider";

interface CounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** Seconds. */
  duration?: number;
  className?: string;
}

/**
 * Indian digit grouping (1,23,456.7) done by hand — never Intl — so the server and every
 * browser render byte-identical text (no hydration mismatch).
 */
export function formatNumber(n: number, decimals = 0): string {
  const fixed = Math.abs(n).toFixed(decimals);
  const [int = "0", frac] = fixed.split(".");
  const last3 = int.slice(-3);
  const rest = int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  const grouped = rest ? `${rest},${last3}` : last3;
  return `${n < 0 ? "-" : ""}${grouped}${frac ? `.${frac}` : ""}`;
}

/**
 * Number that counts up from 0 when it scrolls into view. The server (and the first client
 * render) show the final value — good for SEO, no-JS and hydration. The count-up only starts
 * after mount, and React owns the text the whole time (no direct DOM writes).
 */
export function Counter({ value, prefix = "", suffix = "", decimals = 0, duration = 1.8, className }: CounterProps) {
  const enabled = useMotionEnabled();
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) {
      setDisplay(value);
      return;
    }
    // Already visible on load (e.g. above the fold)? Don't flash it back to 0.
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      setDisplay(value);
      return;
    }
    setDisplay(0);
    let stop: (() => void) | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        const controls = animate(0, value, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: setDisplay });
        stop = () => controls.stop();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      stop?.();
    };
  }, [enabled, value, duration]);

  return (
    <span className={className}>
      <span className="sr-only">
        {prefix}
        {formatNumber(value, decimals)}
        {suffix}
      </span>
      <span aria-hidden ref={ref}>
        {prefix}
        <span className="tabular-nums">{formatNumber(display, decimals)}</span>
        {suffix}
      </span>
    </span>
  );
}
