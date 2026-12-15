"use client";

import { Fragment, useRef } from "react";

import { useRevealOnView } from "@/hooks/use-reveal-on-view";

type SplitTag = "h1" | "h2" | "h3" | "p" | "span" | "div";

interface SplitTextProps {
  text: string;
  as?: SplitTag;
  className?: string;
  /** Seconds before the first word starts. */
  delay?: number;
  /** Milliseconds between words. */
  stagger?: number;
  immediate?: boolean;
}

/**
 * Text that rises word by word out of a mask. The words are the real, only copy of the text
 * (whole words separated by real spaces), so screen readers, search engines and copy-paste get it
 * exactly once. With motion off — recruiter mode, reduced motion, no JS — it is plain text.
 */
export function SplitText({ text, as: Tag = "span", className, delay = 0, stagger = 35, immediate }: SplitTextProps) {
  const ref = useRef<HTMLElement>(null);
  useRevealOnView(ref, { immediate, amount: 0.1, rootMargin: "0px" });

  const words = text.split(/\s+/).filter(Boolean);
  return (
    <Tag ref={ref as React.RefObject<never>} data-split="" className={className} style={{ "--split-delay": `${delay}s`, "--split-stagger": `${stagger}ms` } as React.CSSProperties}>
      {words.map((word, i) => (
        <Fragment key={`${word}-${i}`}>
          <span className="split-mask">
            <span className="split-unit" style={{ "--i": i } as React.CSSProperties}>
              {word}
            </span>
          </span>
          {i < words.length - 1 && " "}
        </Fragment>
      ))}
    </Tag>
  );
}
