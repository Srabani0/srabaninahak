"use client";

import { Fragment, useRef } from "react";

import { useRevealOnView } from "@/hooks/use-reveal-on-view";

type SplitTag = "h1" | "h2" | "h3" | "p" | "span" | "div";

interface SplitTextProps {
  text: string;
  as?: SplitTag;
  /** Split by word (default) or by character (characters stay grouped per word so lines wrap correctly). */
  by?: "word" | "char";
  className?: string;
  /** Seconds before the first unit starts. */
  delay?: number;
  /** Milliseconds between units. */
  stagger?: number;
  immediate?: boolean;
}

/**
 * Text that rises line-by-line out of a mask. The full string stays in an sr-only span
 * (screen readers never hear split fragments); the visual copy is aria-hidden.
 */
export function SplitText({ text, as: Tag = "span", by = "word", className, delay = 0, stagger, immediate }: SplitTextProps) {
  const ref = useRef<HTMLElement>(null);
  useRevealOnView(ref, { immediate, amount: 0.3 });

  const words = text.split(/\s+/).filter(Boolean);
  let i = 0;

  return (
    <Tag
      ref={ref as React.RefObject<never>}
      data-split=""
      className={className}
      style={
        {
          "--split-delay": `${delay}s`,
          "--split-stagger": `${stagger ?? (by === "char" ? 22 : 55)}ms`,
        } as React.CSSProperties
      }
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, w) => (
          <Fragment key={`${word}-${w}`}>
            <span className="split-mask">
              {by === "word" ? (
                <span className="split-unit" style={{ "--i": i++ } as React.CSSProperties}>
                  {word}
                </span>
              ) : (
                Array.from(word).map((ch, c) => (
                  <span key={c} className="split-unit" style={{ "--i": i++ } as React.CSSProperties}>
                    {ch}
                  </span>
                ))
              )}
            </span>
            {w < words.length - 1 && " "}
          </Fragment>
        ))}
      </span>
    </Tag>
  );
}
