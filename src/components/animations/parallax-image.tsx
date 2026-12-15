"use client";

import { m, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";

import { SmartImage } from "@/components/ui/smart-image";
import { useHasFinePointer } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { useMotionEnabled } from "./experience-provider";
import { MotionScope } from "./motion-scope";

interface ParallaxImageProps {
  src: string;
  alt: string;
  /** Container classes — give it a size/aspect ratio, e.g. "aspect-[4/3] rounded-3xl". */
  className?: string;
  sizes?: string;
  priority?: boolean;
  /** 0–0.3: how far the image drifts while the container scrolls through the viewport. */
  speed?: number;
  /** 3D tilt toward the pointer on hover. */
  tilt?: boolean;
}

/** Image that drifts inside its frame on scroll, with optional hover tilt. */
export function ParallaxImage({ src, alt, className, sizes = "(min-width: 1024px) 50vw, 100vw", priority, speed = 0.12, tilt = false }: ParallaxImageProps) {
  const enabled = useMotionEnabled();
  const finePointer = useHasFinePointer();
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`-${speed * 50}%`, `${speed * 50}%`]);

  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const rotateX = useSpring(rx, { stiffness: 160, damping: 18 });
  const rotateY = useSpring(ry, { stiffness: 160, damping: 18 });
  const tiltActive = tilt && enabled && finePointer;

  return (
    <MotionScope>
      <m.div
        ref={ref}
        className={cn("relative overflow-hidden", className)}
        style={tiltActive ? { rotateX, rotateY, transformPerspective: 900 } : undefined}
        onPointerMove={(e) => {
          if (!tiltActive || !ref.current) return;
          const r = ref.current.getBoundingClientRect();
          ry.set(((e.clientX - r.left) / r.width - 0.5) * 10);
          rx.set(-((e.clientY - r.top) / r.height - 0.5) * 10);
        }}
        onPointerLeave={() => {
          rx.set(0);
          ry.set(0);
        }}
      >
        <m.div
          className="absolute inset-x-0"
          style={{
            top: enabled ? `-${speed * 100}%` : 0,
            bottom: enabled ? `-${speed * 100}%` : 0,
            y: enabled ? y : 0,
          }}
        >
          <SmartImage src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
        </m.div>
      </m.div>
    </MotionScope>
  );
}
