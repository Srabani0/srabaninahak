"use client";

import { useEffect, useState } from "react";

import { useMotionEnabled } from "@/components/animations/experience-provider";

/**
 * Cycles through roles. Each word is first "pencilled" in handwriting, then inked over in the
 * display face (sketch → solid). Announces only the full list to screen readers.
 */
export function RoleCycler({ roles, interval = 2800 }: { roles: string[]; interval?: number }) {
  const enabled = useMotionEnabled();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!enabled || roles.length < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % roles.length), interval);
    return () => window.clearInterval(id);
  }, [enabled, roles.length, interval]);

  if (roles.length === 0) return null;
  const role = roles[enabled ? index : 0] ?? roles[0];

  return (
    <span className="relative inline-grid align-baseline">
      <span className="sr-only">{roles.join(", ")}</span>
      <span key={role} aria-hidden className="col-start-1 row-start-1 inline-grid">
        <span className="role-pencil col-start-1 row-start-1 font-hand font-normal text-muted">{role}</span>
        <span className="role-ink col-start-1 row-start-1 text-accent-ink">{role}</span>
      </span>
    </span>
  );
}
