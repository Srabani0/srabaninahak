"use client";

import { domAnimation, LazyMotion, MotionConfig, type FeatureBundle } from "framer-motion";

import { useMotionEnabled } from "./experience-provider";

/**
 * Enables Framer Motion's light `m.*` components for its children and makes them follow the site's
 * motion setting. Used only by the few components that need it, so other pages never download it.
 */
export function MotionScope({ features = domAnimation, children }: { features?: FeatureBundle; children: React.ReactNode }) {
  const enabled = useMotionEnabled();
  return (
    <LazyMotion features={features} strict>
      <MotionConfig reducedMotion={enabled ? "never" : "always"}>{children}</MotionConfig>
    </LazyMotion>
  );
}
