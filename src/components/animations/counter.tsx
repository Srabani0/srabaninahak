"use client";

import { animate } from "framer-motion";
import { useEffect, useRef } from "react";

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
 * Number that counts up from 0 when it scrolls into view. SSR renders the final value
 * (good for SEO / no-JS); screen readers always get the final value via an sr-only copy.
 */
export function Counter({ value, prefix = "", suffix = "", decimals = 0, duration = 1.8, className }: CounterProps) {
  const enabled = useMotionEnabled();
  const numberRef = useRef<HTMLSpanElement>(null);
  const format = (n: number) =>
    new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n);

  useEffect(() => {
    const el = numberRef.current;
    if (!el) return;
    const fmt = (n: number) =>
      new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n);
    if (!enabled) {
      el.textContent = fmt(value);
      return;
    }
    el.textContent = fmt(0);
    let stop: (() => void) | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        const controls = animate(0, value, {
          duration,
          ease: [0.16, 1, 0.3, 1],
          onUpdate: (v) => {
            el.textContent = fmt(v);
          },
        });
        stop = () => controls.stop();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      stop?.();
    };
  }, [enabled, value, decimals, duration]);

  return (
    <span className={className}>
      <span className="sr-only">
        {prefix}
        {format(value)}
        {suffix}
      </span>
      <span aria-hidden>
        {prefix}
        <span ref={numberRef} className="tabular-nums">
          {format(value)}
        </span>
        {suffix}
      </span>
    </span>
  );
}
