"use client";

import { useRef } from "react";

import { useGsapScene } from "@/hooks/use-gsap-scene";
import { cn } from "@/lib/utils";

interface SketchbookScrollProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * GSAP + ScrollTrigger scene: pins the section and scrolls its track horizontally as the page
 * scrolls vertically ("flipping through a sketchbook"). GSAP is loaded lazily and the scene only
 * exists when motion is enabled — otherwise the track is a normal, swipeable horizontal scroller.
 */
export function SketchbookScroll({ children, className }: SketchbookScrollProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useGsapScene(sectionRef, ({ gsap }, root) => {
    const track = root.querySelector<HTMLElement>("[data-track]");
    if (!track) return;
    const distance = () => Math.max(0, track.scrollWidth - root.clientWidth);
    // Neutralise the fallback horizontal overflow while GSAP drives the track.
    track.style.overflowX = "visible";

    gsap.to(track, {
      x: () => -distance(),
      ease: "none",
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.6,
        invalidateOnRefresh: true,
      },
    });
    // Each card straightens from a slight tilt as it passes the centre.
    gsap.utils.toArray<HTMLElement>("[data-page]", root).forEach((page, i) => {
      gsap.fromTo(page, { rotate: i % 2 ? 3 : -3 }, { rotate: 0, ease: "none", scrollTrigger: { trigger: root, start: "top top", end: () => `+=${distance()}`, scrub: true } });
    });
    return () => {
      track.style.overflowX = "";
    };
  });

  return (
    <section ref={sectionRef} className={cn("relative overflow-hidden", className)}>
      <div data-track className="flex w-max snap-x snap-mandatory gap-6 overflow-x-auto px-5 py-10 sm:px-8 lg:px-12">
        {children}
      </div>
    </section>
  );
}
