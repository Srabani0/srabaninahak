"use client";

import { useState } from "react";

export interface DayViews {
  /** YYYY-MM-DD */
  date: string;
  views: number;
}

const W = 720;
const H = 220;
const PAD = { top: 12, right: 8, bottom: 28, left: 36 };

function niceMax(n: number) {
  if (n <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(n));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * pow).find((s) => n / s <= 4) ?? pow * 10;
  return Math.ceil(n / step) * step;
}

const label = (d: string, opts: Intl.DateTimeFormatOptions) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { ...opts, timeZone: "UTC" });

/**
 * Single-series daily bar chart: thin accent bars with 4px rounded tops anchored to the baseline,
 * 2px gaps, recessive grid, a hover/focus tooltip on full-height hit targets, and a table view.
 */
export function ViewsChart({ days }: { days: DayViews[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...days.map((d) => d.views)));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / Math.max(1, days.length);
  const barW = Math.max(2, Math.min(18, slot - 2));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(max * t));
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
  const total = days.reduce((a, d) => a + d.views, 0);
  const hovered = active !== null ? days[active] : undefined;

  return (
    <figure className="relative">
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" role="img" aria-label={`Daily page views for the last ${days.length} days, ${total} in total. A table version follows.`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={1} strokeDasharray={t === 0 ? undefined : "2 4"} />
              <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-[var(--muted)] font-mono text-[10px]">
                {t}
              </text>
            </g>
          ))}
          {days.map((d, i) => {
            const x = PAD.left + i * slot + (slot - barW) / 2;
            const h = d.views > 0 ? Math.max(2, (d.views / max) * plotH) : 0;
            const top = PAD.top + plotH - h;
            const r = Math.min(4, barW / 2, h);
            const isActive = active === i;
            return (
              <g key={d.date}>
                {h > 0 && (
                  <path
                    d={`M${x},${PAD.top + plotH} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${PAD.top + plotH} Z`}
                    fill="var(--accent)"
                    opacity={active === null || isActive ? 1 : 0.45}
                    stroke={isActive ? "var(--fg)" : "none"}
                    strokeWidth={1.5}
                  />
                )}
                {/* Hit target: the whole column, bigger than the mark. */}
                <rect
                  x={PAD.left + i * slot}
                  y={PAD.top}
                  width={slot}
                  height={plotH}
                  fill="transparent"
                  aria-hidden
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                />
              </g>
            );
          })}
          {days.map((d, i) =>
            i % 7 === 0 || i === days.length - 1 ? (
              <text key={d.date} x={PAD.left + i * slot + slot / 2} y={H - 8} textAnchor="middle" className="fill-[var(--muted)] font-mono text-[10px]">
                {label(d.date, { day: "numeric", month: "short" })}
              </text>
            ) : null,
          )}
        </svg>
        {hovered && active !== null && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-xl border-2 border-fg bg-surface px-3 py-2 text-xs shadow-[3px_3px_0_0_var(--fg)]"
            style={{ left: `${((PAD.left + active * slot + slot / 2) / W) * 100}%` }}
          >
            <span className="block font-mono text-muted">{label(hovered.date, { weekday: "short", day: "numeric", month: "short" })}</span>
            <span className="font-bold">
              {hovered.views} view{hovered.views === 1 ? "" : "s"}
            </span>
          </div>
        )}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-mono text-xs uppercase tracking-widest text-muted hover:text-fg">Show as table</summary>
        <div className="mt-3 max-h-64 overflow-y-auto rounded-xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-surface">
              <tr className="border-b border-line">
                <th scope="col" className="px-3 py-2 font-semibold">Date</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Views</th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.date} className="border-b border-line last:border-0">
                  <td className="px-3 py-1.5">{label(d.date, { weekday: "short", day: "numeric", month: "short" })}</td>
                  <td className="px-3 py-1.5 text-right font-mono">{d.views}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
