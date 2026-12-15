"use client";

import dynamic from "next/dynamic";

import { useHasFinePointer } from "@/hooks/use-media-query";
import { useMotionEnabled } from "./experience-provider";

const CustomCursorView = dynamic(() => import("./custom-cursor-view").then((mod) => mod.CustomCursorView), { ssr: false });

/** The pencil cursor. Phones, reduced motion and recruiter mode never download its code. */
export function CustomCursor() {
  const enabled = useMotionEnabled();
  const finePointer = useHasFinePointer();
  return enabled && finePointer ? <CustomCursorView /> : null;
}
