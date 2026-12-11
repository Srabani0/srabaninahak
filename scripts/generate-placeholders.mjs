/**
 * Generates on-brand "sketch" placeholder SVGs into /public/seed.
 * Deterministic (seeded PRNG) so re-running produces identical files.
 * Usage: node scripts/generate-placeholders.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = join(process.cwd(), "public", "seed");
mkdirSync(OUT, { recursive: true });

const PAPER = "#F6F1E7";
const INK = "#1A1A1A";
const CORAL = "#FF5A3C";
const TEAL = "#0F766E";

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A hand-drawn-looking rectangle: each edge is a slightly wobbly quadratic curve, drawn twice. */
function sketchRect(r, x, y, w, h, stroke, width = 2.5) {
  const j = (n = 3) => (r() - 0.5) * n * 2;
  const pass = () => {
    const p = [
      [x + j(), y + j()],
      [x + w + j(), y + j()],
      [x + w + j(), y + h + j()],
      [x + j(), y + h + j()],
    ];
    let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
    for (let i = 1; i <= 4; i++) {
      const a = p[(i - 1) % 4];
      const b = p[i % 4];
      const cx = (a[0] + b[0]) / 2 + j(4);
      const cy = (a[1] + b[1]) / 2 + j(4);
      d += ` Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
    }
    return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  return pass() + pass();
}

function sketchLine(r, x1, y1, x2, y2, stroke, width = 2.5) {
  const j = () => (r() - 0.5) * 6;
  return `<path d="M${x1} ${y1} Q${((x1 + x2) / 2 + j()).toFixed(1)} ${((y1 + y2) / 2 + j()).toFixed(1)} ${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>`;
}

function scribbleFill(r, x, y, w, h, stroke) {
  let d = "";
  for (let i = 0; i < w + h; i += 14) {
    const sx = x + Math.min(i, w);
    const sy = y + Math.max(0, i - w);
    const ex = x + Math.max(0, i - h);
    const ey = y + Math.min(i, h);
    d += `M${(sx + (r() - 0.5) * 3).toFixed(1)} ${sy.toFixed(1)} L${ex.toFixed(1)} ${(ey + (r() - 0.5) * 3).toFixed(1)} `;
  }
  return `<path d="${d}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>`;
}

/** XML-escape text content (an unescaped "&" makes the whole SVG fail to render). */
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function frame(w, h, body, label, accent) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<defs><pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="${INK}" opacity="0.13"/></pattern></defs>
<rect width="${w}" height="${h}" fill="${PAPER}"/>
<rect width="${w}" height="${h}" fill="url(#dots)"/>
${body}
<text x="${w - 28}" y="${h - 28}" text-anchor="end" font-family="Caveat, 'Segoe Print', 'Comic Sans MS', cursive" font-size="${Math.round(h / 16)}" fill="${accent}">${esc(label)}</text>
</svg>`;
}

/** Browser-window wireframe — for projects. */
function wireframe(seed, label, accent) {
  const r = rng(seed);
  const W = 1600;
  const H = 1000;
  let b = sketchRect(r, 120, 110, 1360, 760, INK, 3);
  b += sketchLine(r, 120, 180, 1480, 180, INK);
  for (let i = 0; i < 3; i++) b += `<circle cx="${165 + i * 34}" cy="145" r="9" fill="none" stroke="${INK}" stroke-width="2.5"/>`;
  b += sketchRect(r, 180, 240, 560, 300, accent, 3) + scribbleFill(r, 190, 250, 540, 280, accent);
  b += sketchLine(r, 800, 270, 1400, 270, INK, 6) + sketchLine(r, 800, 320, 1300, 320, INK, 3);
  b += sketchLine(r, 800, 360, 1340, 360, INK, 3) + sketchLine(r, 800, 400, 1180, 400, INK, 3);
  b += sketchRect(r, 800, 450, 220, 70, TEAL, 3);
  for (let i = 0; i < 3; i++) b += sketchRect(r, 180 + i * 440, 600, 400, 220, INK, 2.5);
  b += `<path d="M1120 520 q60 -40 120 -10" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"/><path d="M1232 498 l10 12 -14 6" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>`;
  return frame(W, H, b, label, accent);
}

/** Landscape "photo" sketch — for gallery/events. */
function photo(seed, label, accent) {
  const r = rng(seed);
  const W = 1200;
  const H = r() > 0.5 ? 900 : 1500; // mixed aspect ratios for masonry
  let b = sketchRect(r, 60, 60, W - 120, H - 120, INK, 3);
  const sunX = 250 + r() * 700;
  b += `<circle cx="${sunX}" cy="${H * 0.3}" r="70" fill="none" stroke="${accent}" stroke-width="3"/>`;
  b += scribbleFill(r, sunX - 50, H * 0.3 - 50, 100, 100, accent);
  const base = H * 0.72;
  b += `<path d="M60 ${base} L${300 + r() * 100} ${H * 0.45} L${520 + r() * 80} ${base - 60} L${780 + r() * 80} ${H * 0.4} L${W - 60} ${base}" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  b += sketchLine(r, 60, base + 40, W - 60, base + 30, TEAL, 3);
  return frame(W, H, b, label, accent);
}

function portrait(seed, label, accent, size = 1000) {
  const r = rng(seed);
  const S = size;
  let b = `<circle cx="${S / 2}" cy="${S * 0.4}" r="${S * 0.17}" fill="none" stroke="${INK}" stroke-width="3"/>`;
  b += `<circle cx="${S / 2 + 3}" cy="${S * 0.4 - 2}" r="${S * 0.17}" fill="none" stroke="${INK}" stroke-width="1.5" opacity="0.6"/>`;
  b += `<path d="M${S * 0.2} ${S * 0.9} Q${S / 2} ${S * 0.5} ${S * 0.8} ${S * 0.9}" fill="none" stroke="${INK}" stroke-width="3"/>`;
  b += scribbleFill(r, S * 0.36, S * 0.66, S * 0.28, S * 0.2, accent);
  b += `<path d="M${S * 0.12} ${S * 0.18} q30 -40 70 -10" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>`;
  return frame(S, S, b, label, accent);
}

function certificate(seed, label) {
  const r = rng(seed);
  const W = 1400;
  const H = 1000;
  let b = sketchRect(r, 70, 70, W - 140, H - 140, INK, 3) + sketchRect(r, 100, 100, W - 200, H - 200, TEAL, 2);
  b += sketchLine(r, 400, 280, 1000, 280, INK, 7) + sketchLine(r, 330, 380, 1070, 380, INK, 3);
  b += sketchLine(r, 380, 430, 1020, 430, INK, 3) + sketchLine(r, 450, 480, 950, 480, INK, 3);
  b += `<circle cx="700" cy="700" r="90" fill="none" stroke="${CORAL}" stroke-width="4"/><circle cx="700" cy="700" r="70" fill="none" stroke="${CORAL}" stroke-width="2"/>`;
  b += `<path d="M650 780 l-30 120 50 -30 30 40 M750 780 l30 120 -50 -30 -30 40" fill="none" stroke="${CORAL}" stroke-width="3" stroke-linejoin="round"/>`;
  b += sketchLine(r, 220, 820, 480, 820, INK, 2.5) + sketchLine(r, 920, 820, 1180, 820, INK, 2.5);
  return frame(W, H, b, label, CORAL);
}

function og(label) {
  const r = rng(99);
  const W = 1200;
  const H = 630;
  let b = sketchRect(r, 50, 50, W - 100, H - 100, INK, 3);
  b += `<text x="100" y="300" font-family="Georgia, serif" font-size="96" font-weight="700" fill="${INK}">Sketch → Code</text>`;
  b += `<path d="M100 330 q300 30 600 0" fill="none" stroke="${CORAL}" stroke-width="6" stroke-linecap="round"/>`;
  return frame(W, H, b, label, CORAL);
}

const files = {
  "project-1.svg": wireframe(1, "quest map v0.3", CORAL),
  "project-2.svg": wireframe(2, "gift builder flow", TEAL),
  "project-3.svg": wireframe(3, "fest registration", CORAL),
  "project-4.svg": wireframe(4, "client dashboard", TEAL),
  "venture-dsa.svg": wireframe(5, "level 1: arrays island", CORAL),
  "venture-petal.svg": wireframe(6, "petal & papers", TEAL),
  "portrait.svg": portrait(7, "hi, it's me", CORAL),
  "avatar-1.svg": portrait(8, "", TEAL, 400),
  "avatar-2.svg": portrait(9, "", CORAL, 400),
  "avatar-3.svg": portrait(10, "", TEAL, 400),
  "certificate.svg": certificate(11, "certificate"),
  "og-default.svg": og("srabani.dev"),
  "logo-nexus.svg": portrait(12, "", TEAL, 200),
};
for (let i = 1; i <= 12; i++) {
  files[`photo-${i}.svg`] = photo(100 + i, `photo ${String(i).padStart(2, "0")}`, i % 2 ? CORAL : TEAL);
}

for (const [name, svg] of Object.entries(files)) writeFileSync(join(OUT, name), svg);
console.log(`Generated ${Object.keys(files).length} placeholders in public/seed`);
