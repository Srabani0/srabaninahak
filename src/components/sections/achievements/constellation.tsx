"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { useMotionEnabled } from "@/components/animations/experience-provider";
import type { Achievement } from "@/db/schema";
import { LEVEL_LABEL } from "@/lib/achievements";
import { cn, formatEventDate } from "@/lib/utils";

export type ConstellationStar = Pick<Achievement, "slug" | "title" | "date" | "level" | "category" | "organizer">;

const LEVEL_RADIUS: Record<Achievement["level"], number> = { college: 3.2, institution: 3.4, inter_college: 3.6, university: 4, district: 4.3, state: 4.8, national: 6.2, international: 7.6 };
const PALETTE = ["#FF5A3C", "#5EEAD4", "#FDE68A", "#C4B5FD", "#F9A8D4", "#ECE8DF"];

/** Deterministic 0..1 pseudo-random from a string (stable layout between renders/visits). */
function hash01(input: string, salt = 0): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < input.length; i++) h = Math.imul(h ^ input.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

interface PlacedStar extends ConstellationStar {
  x: number;
  y: number;
  r: number;
  color: string;
  year: string;
}

/**
 * Achievements as stars on a night sky. Columns = years; size = level; colour = category.
 * Stars within a year are joined into a constellation; years are linked by a faint thread.
 *
 * Rendering: <canvas> paints the sky (twinkling background stars, lines drawing in, glows).
 * Interaction: every star also has a real, invisible <Link> positioned over it, so the sky is
 * fully keyboard/screen-reader accessible and works with the custom cursor.
 */
export function Constellation({ stars }: { stars: ConstellationStar[] }) {
  const motion = useMotionEnabled();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hovered, setHovered] = useState<string | null>(null);
  const hoveredRef = useRef<string | null>(null);
  hoveredRef.current = hovered;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const categories = useMemo(() => [...new Set(stars.map((s) => s.category))], [stars]);
  const years = useMemo(() => [...new Set(stars.map((s) => s.date.slice(0, 4)))].sort(), [stars]);

  const placed: PlacedStar[] = useMemo(() => {
    if (!size.w) return [];
    const padX = Math.min(80, size.w * 0.08);
    const padY = 56;
    const colW = (size.w - padX * 2) / Math.max(1, years.length);
    return years.flatMap((year, col) => {
      const group = stars.filter((s) => s.date.startsWith(year)).sort((a, b) => a.date.localeCompare(b.date));
      return group.map((s, j) => {
        const baseY = padY + ((j + 1) * (size.h - padY * 2 - 30)) / (group.length + 1);
        return {
          ...s,
          year,
          x: padX + colW * (col + 0.5) + (hash01(s.slug, 1) - 0.5) * colW * 0.55,
          y: baseY + (hash01(s.slug, 2) - 0.5) * 50,
          r: LEVEL_RADIUS[s.level],
          color: PALETTE[categories.indexOf(s.category) % PALETTE.length] ?? "#ECE8DF",
        };
      });
    });
  }, [stars, years, categories, size]);

  // Canvas painting loop (continuous when motion is on; a single frame otherwise).
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !size.w) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size.w * dpr;
    canvas.height = size.h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const dust = Array.from({ length: Math.round((size.w * size.h) / 5000) }, (_, i) => ({
      x: hash01(`d${i}`, 3) * size.w,
      y: hash01(`d${i}`, 4) * size.h,
      r: 0.4 + hash01(`d${i}`, 5) * 1.1,
      phase: hash01(`d${i}`, 6) * Math.PI * 2,
    }));

    // Constellation segments: within a year (sorted by y), plus a faint thread between years.
    const segments: [PlacedStar, PlacedStar, number][] = [];
    years.forEach((year, i) => {
      const group = placed.filter((s) => s.year === year).sort((a, b) => a.y - b.y);
      group.slice(1).forEach((s, j) => segments.push([group[j]!, s, 0.55]));
      const nextGroup = placed.filter((s) => s.year === years[i + 1]);
      const last = group[group.length - 1];
      if (last && nextGroup.length) {
        const target = nextGroup.reduce((best, s) => (Math.abs(s.y - last.y) < Math.abs(best.y - last.y) ? s : best));
        segments.push([last, target, 0.16]);
      }
    });

    let raf = 0;
    const start = performance.now();
    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, size.w, size.h);

      for (const d of dust) {
        ctx.globalAlpha = motion ? 0.35 + 0.35 * Math.sin(t * 1.6 + d.phase) : 0.5;
        ctx.fillStyle = "#ECE8DF";
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lines "draw in" over the first 1.6s (instantly without motion).
      const lineProgress = motion ? Math.min(1, t / 1.6) : 1;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 5]);
      for (const [a, b, alpha] of segments) {
        const active = hoveredRef.current && (a.slug === hoveredRef.current || b.slug === hoveredRef.current);
        ctx.globalAlpha = active ? 0.9 : alpha;
        ctx.strokeStyle = "#ECE8DF";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x + (b.x - a.x) * lineProgress, a.y + (b.y - a.y) * lineProgress);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      for (const s of placed) {
        const isHover = s.slug === hoveredRef.current;
        const pulse = motion ? 1 + 0.08 * Math.sin(t * 2 + hash01(s.slug, 7) * 6) : 1;
        const r = s.r * pulse * (isHover ? 1.6 : 1);
        ctx.globalAlpha = 1;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = isHover ? 28 : 14;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        // Four-point sparkle on bigger stars.
        if (s.r >= 6 || isHover) {
          ctx.strokeStyle = s.color;
          ctx.globalAlpha = 0.7;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(s.x - r * 2.6, s.y);
          ctx.lineTo(s.x + r * 2.6, s.y);
          ctx.moveTo(s.x, s.y - r * 2.6);
          ctx.lineTo(s.x, s.y + r * 2.6);
          ctx.stroke();
        }
        if (isHover) {
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = "#ECE8DF";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(s.x, s.y, r + 9, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      if (motion) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
    // `hovered` is read via a ref inside the loop; it's a dependency only to repaint the static frame.
  }, [placed, years, size, motion, hovered]);

  const active = placed.find((s) => s.slug === hovered);

  return (
    <div>
      <div
        ref={wrapRef}
        className="relative h-[min(72vh,640px)] min-h-[420px] overflow-hidden rounded-[2rem] border-2 border-fg bg-[radial-gradient(ellipse_at_top,#1b2330,#0b0e13_70%)] text-[#ECE8DF]"
      >
        <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />

        <ul aria-label="Achievements" className="absolute inset-0">
          {placed.map((s) => (
            <li key={s.slug}>
              <Link
                href={`/achievements/${s.slug}`}
                data-cursor="View"
                aria-label={`${s.title} — ${LEVEL_LABEL[s.level]}, ${formatEventDate(s.date)}`}
                onMouseEnter={() => setHovered(s.slug)}
                onMouseLeave={() => setHovered((h) => (h === s.slug ? null : h))}
                onFocus={() => setHovered(s.slug)}
                onBlur={() => setHovered((h) => (h === s.slug ? null : h))}
                className="absolute size-10 -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-[#ECE8DF]"
                style={{ left: s.x, top: s.y }}
              />
              {size.w >= 640 && hovered !== s.slug && (
                <span aria-hidden className="pointer-events-none absolute w-40 -translate-x-1/2 text-center text-xs leading-snug text-[#ECE8DF]/85" style={{ left: s.x, top: s.y + 16 }}>
                  {s.title.length > 48 ? `${s.title.slice(0, 46)}…` : s.title}
                </span>
              )}
            </li>
          ))}
        </ul>

        {years.map((y, i) => (
          <span key={y} aria-hidden className="absolute bottom-4 -translate-x-1/2 font-hand text-2xl text-[#ECE8DF]/70" style={{ left: `${(i + 0.5) * (100 / years.length)}%` }}>
            {y}
          </span>
        ))}

        {active && (
          <div
            role="tooltip"
            className={cn(
              "pointer-events-none absolute z-10 w-64 rounded-2xl border border-[#ECE8DF]/25 bg-[#0b0e13]/90 p-4 text-sm shadow-xl backdrop-blur",
              active.x > size.w * 0.6 ? "-translate-x-[calc(100%+20px)]" : "translate-x-5",
              active.y > size.h * 0.6 ? "-translate-y-full" : "",
            )}
            style={{ left: active.x, top: active.y }}
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: active.color }}>
              {LEVEL_LABEL[active.level]} · {active.category}
            </p>
            <p className="mt-1 font-display text-base font-bold leading-snug">{active.title}</p>
            <p className="mt-1 text-[#ECE8DF]/70">{[active.organizer, formatEventDate(active.date)].filter(Boolean).join(" · ")}</p>
            <p className="mt-2 font-hand text-lg text-[#FDE68A]">click to open ✶</p>
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
        {categories.map((c, i) => (
          <span key={c} className="inline-flex items-center gap-2">
            <span className="size-2.5 rounded-full border border-fg/30" style={{ background: PALETTE[i % PALETTE.length] }} aria-hidden />
            {c}
          </span>
        ))}
        <span className="ml-auto font-hand text-lg">bigger star = bigger stage (college → state → national)</span>
      </div>
    </div>
  );
}
