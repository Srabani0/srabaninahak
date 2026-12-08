"use client";

import { useEffect, useRef, useState } from "react";

import { Modal } from "@/components/ui/modal";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

/**
 * Konami code (↑↑↓↓←→←→BA) → paper-confetti burst + a secret message.
 * Also leaves a friendly note in the dev console.
 */
export function EasterEggs() {
  const [found, setFound] = useState(false);
  const progress = useRef(0);

  useEffect(() => {
    console.log(
      "%c✶ hi, curious dev! %cThis site was sketched on paper first. Try the Konami code ↑↑↓↓←→←→BA",
      "font: 700 16px system-ui; color: #FF5A3C",
      "font: 14px system-ui",
    );
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable='true']")) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      progress.current = key === KONAMI[progress.current] ? progress.current + 1 : key === KONAMI[0] ? 1 : 0;
      if (progress.current === KONAMI.length) {
        progress.current = 0;
        setFound(true);
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "off";
        if (!reduced) launchConfetti();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <Modal open={found} onClose={() => setFound(false)} label="Secret message" tone="paper" className="items-center justify-center p-6">
      <div className="bg-dots max-w-md -rotate-2 rounded-3xl border-2 border-fg bg-surface p-10 text-center shadow-ink-lg">
        <p className="font-hand text-4xl text-accent-ink">you found it! ✶</p>
        <p className="mt-4 text-lg">
          Only people who read the manual (or love old games) end up here. If you made it this far, we&apos;d probably work well together —
          say hi and mention <span className="marker font-semibold">“konami”</span>.
        </p>
        <button type="button" data-autofocus onClick={() => setFound(false)} className="mt-8 rounded-full border-2 border-fg bg-accent px-6 py-2.5 font-semibold text-on-accent shadow-ink-sm">
          back to work
        </button>
      </div>
    </Modal>
  );
}

/** Lightweight canvas confetti made of little paper scraps (no dependency). */
function launchConfetti() {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "120" });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas.remove();

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#FF5A3C";
  const colors = [accent, "#0F766E", "#FDE68A", "#1A1A1A", "#F9A8D4", "#F6F1E7"];
  const pieces = Array.from({ length: 170 }, () => ({
    x: W / 2 + (Math.random() - 0.5) * 120,
    y: H * 0.65,
    vx: (Math.random() - 0.5) * 16,
    vy: -Math.random() * 18 - 8,
    w: 6 + Math.random() * 8,
    h: 8 + Math.random() * 10,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    color: colors[Math.floor(Math.random() * colors.length)] ?? accent,
  }));

  const start = performance.now();
  const frame = (now: number) => {
    const elapsed = now - start;
    ctx.clearRect(0, 0, W, H);
    for (const p of pieces) {
      p.vy += 0.42; // gravity
      p.vx *= 0.99; // air drag
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.rot * 2)); // fake 3D flutter
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, 1 - elapsed / 4200);
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (elapsed < 4200) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
