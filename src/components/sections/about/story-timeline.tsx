"use client";

import { useRef } from "react";

import { Reveal } from "@/components/animations/reveal";
import { useGsapScene } from "@/hooks/use-gsap-scene";
import type { TimelineItem } from "@/types/content";

/**
 * Story timeline: a pencil line draws down the page in sync with scroll (GSAP scrub), and each
 * year's dot fills with accent as the line reaches it. Static line when motion is off.
 */
export function StoryTimeline({ items }: { items: TimelineItem[] }) {
  const ref = useRef<HTMLOListElement>(null);

  useGsapScene(ref, ({ gsap }, root) => {
    const line = root.querySelector("[data-line]");
    gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: root, start: "top 70%", end: "bottom 60%", scrub: 0.5 } });
    gsap.utils.toArray<HTMLElement>("[data-dot]", root).forEach((dot) => {
      gsap.fromTo(dot, { backgroundColor: "transparent", scale: 0.6 }, { backgroundColor: "var(--accent)", scale: 1, ease: "back.out(3)", scrollTrigger: { trigger: dot, start: "top 62%", toggleActions: "play none none reverse" } });
    });
  });

  return (
    <ol ref={ref} className="relative ml-3 space-y-14 sm:ml-6">
      <span data-line aria-hidden className="absolute left-0 top-2 h-[calc(100%-1rem)] w-[3px] origin-top -translate-x-1/2 rounded-full bg-fg" />
      {items.map((item, i) => (
        <li key={`${item.year}-${i}`} className="relative pl-10 sm:pl-16">
          <span data-dot aria-hidden className="absolute left-0 top-2 size-5 -translate-x-1/2 rounded-full border-[3px] border-fg bg-accent" />
          <Reveal y={20}>
            <p className="font-hand text-3xl text-accent-ink">{item.year}</p>
            <h3 className="mt-1 text-2xl font-bold sm:text-3xl">{item.title}</h3>
            <p className="mt-2 max-w-xl text-muted">{item.description}</p>
          </Reveal>
        </li>
      ))}
    </ol>
  );
}
