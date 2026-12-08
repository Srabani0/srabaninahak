"use client";

import { useEffect, useRef, useState } from "react";

/* Hand-drawn "404" + a paper plane, in a 420×240 sketch box. */
const STROKES = [
  // 4
  "M78 42 C 68 80, 52 112, 40 138 C 70 136, 100 137, 128 136",
  "M104 70 C 104 110, 106 150, 105 196",
  // 0
  "M210 44 C 172 44, 160 98, 162 124 C 164 168, 186 194, 212 192 C 240 190, 258 160, 258 118 C 258 76, 238 44, 210 44",
  // 4
  "M328 42 C 318 80, 302 112, 290 138 C 320 136, 350 137, 378 136",
  "M354 70 C 354 110, 356 150, 355 196",
  // paper plane doodle
  "M330 210 L 404 186 L 352 228 L 348 212 Z",
  "M348 212 L 404 186",
];
/** Zig-zag path the eraser scrubs along. */
const ERASE = "M20 60 L 400 38 L 26 108 L 404 96 L 22 160 L 404 150 L 30 214 L 404 206";

/**
 * 404 illustration: the sketch draws itself, then an eraser zig-zags across and rubs most of it
 * out (an SVG mask whose black stroke grows behind the eraser). Static (fully drawn) when motion
 * is off.
 */
export function ErasedSketch() {
  const [animate, setAnimate] = useState(false);
  const motionRef = useRef<SVGAnimateMotionElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "off";
    if (reduced) return;
    setAnimate(true);
    // The eraser starts moving once the drawing is done (matches the CSS mask delay).
    const id = window.setTimeout(() => motionRef.current?.beginElement(), 1700);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <svg viewBox="0 0 420 240" className={animate ? "erase-anim w-full max-w-xl" : "w-full max-w-xl"} role="img" aria-label="A hand-drawn 404 being erased">
      <defs>
        <mask id="eraser-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="420" height="240">
          <rect width="420" height="240" fill="white" />
          {/* Dark grey (not black) leaves a faint ghost of the drawing, like real eraser marks. */}
          <path className="erase-trail" d={ERASE} pathLength={1} fill="none" stroke="#1c1c1c" strokeWidth="46" strokeLinecap="round" strokeLinejoin="round" />
        </mask>
      </defs>

      <g mask="url(#eraser-mask)" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        {STROKES.map((d, i) => (
          <path key={i} className="sketch-stroke" d={d} pathLength={1} style={{ animationDelay: `${i * 0.18}s` }} />
        ))}
      </g>

      {animate && (
        <g className="eraser-body">
          <g transform="rotate(-25)">
            <rect x="-22" y="-12" width="44" height="24" rx="5" fill="#f9a8d4" stroke="currentColor" strokeWidth="2.5" />
            <rect x="8" y="-12" width="14" height="24" rx="3" fill="#93c5fd" stroke="currentColor" strokeWidth="2.5" />
          </g>
          <animateMotion ref={motionRef} begin="indefinite" dur="2.6s" fill="freeze" path={ERASE} calcMode="linear" />
        </g>
      )}
    </svg>
  );
}
