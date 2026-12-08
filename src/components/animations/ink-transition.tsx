"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { useMotionEnabled } from "./experience-provider";

const EASE = "cubic-bezier(0.76, 0, 0.24, 1)";
const COVER_MS = 620;
const REVEAL_MS = 720;
const FALLBACK_MS = 5000;

/**
 * Ink-wipe route transition.
 *   1. Click on an internal link → ink floods out from the click point (clip-path circle).
 *   2. Navigate while covered (handwritten destination label shows).
 *   3. When the new pathname commits → the ink wipes upward off the new page.
 *
 * Implemented as a capture-phase click listener so it runs before next/link's handler; calling
 * preventDefault() makes <Link> skip its own navigation. Only active when motion is enabled —
 * otherwise links behave normally. Uses the Web Animations API (no extra library).
 */
export function InkTransition() {
  const enabled = useMotionEnabled();
  const router = useRouter();
  const pathname = usePathname();
  const overlayRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLParagraphElement>(null);
  const pending = useRef<{ timer: number } | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!anchor || (anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return;
      if (anchor.dataset.noTransition !== undefined) return;

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return; // same page (hash/search only)
      if (/\.[a-z0-9]{2,5}$/i.test(url.pathname)) return; // files (resume.pdf, sitemap.xml…)
      if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/api")) return;

      const overlay = overlayRef.current;
      if (!overlay) return;
      e.preventDefault();
      if (pending.current) return;

      // Keyboard "clicks" have no coordinates — start from the link's centre instead.
      let { clientX: cx, clientY: cy } = e;
      if (e.detail === 0) {
        const r = anchor.getBoundingClientRect();
        cx = r.left + r.width / 2;
        cy = r.top + r.height / 2;
      }

      const href = url.pathname + url.search + url.hash;
      router.prefetch(href);
      if (labelRef.current) labelRef.current.textContent = `→ ${url.pathname.split("/").filter(Boolean).join(" / ") || "home"}`;

      overlay.setAttribute("data-active", "");
      const timer = window.setTimeout(() => reveal(), FALLBACK_MS);
      pending.current = { timer };

      const cover = overlay.animate(
        [{ clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(150vmax at ${cx}px ${cy}px)` }],
        { duration: COVER_MS, easing: EASE, fill: "forwards" },
      );
      labelRef.current?.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], {
        duration: 300,
        delay: COVER_MS * 0.5,
        fill: "forwards",
      });
      void cover.finished.then(() => router.push(href));
    };

    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [enabled, router]);

  // New route committed → wipe the ink away.
  useEffect(() => {
    if (pending.current) reveal();
  }, [pathname]);

  function reveal() {
    const overlay = overlayRef.current;
    const state = pending.current;
    if (!overlay || !state) return;
    window.clearTimeout(state.timer);
    pending.current = null;
    const wipe = overlay.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 100% 0)" }], {
      duration: REVEAL_MS,
      easing: EASE,
      fill: "forwards",
    });
    void wipe.finished.then(() => {
      overlay.removeAttribute("data-active");
      overlay.getAnimations().forEach((a) => a.cancel());
      labelRef.current?.getAnimations().forEach((a) => a.cancel());
    });
  }

  return (
    <div ref={overlayRef} className="ink-overlay grid place-items-center" aria-hidden>
      <p ref={labelRef} className="font-hand text-4xl opacity-0 sm:text-5xl" />
    </div>
  );
}
