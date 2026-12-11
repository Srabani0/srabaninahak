"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

import { cloudinaryLoader, isCloudinaryUrl } from "@/lib/cloudinary/loader";
import { cn } from "@/lib/utils";

/**
 * next/image that routes Cloudinary URLs through the Cloudinary loader (responsive AVIF/WebP)
 * and serves local SVG placeholders as-is.
 *
 * If an image fails to load, a hand-drawn "missing image" sketch is shown instead of the
 * browser's broken-image icon + raw alt text. The alt text stays available to screen readers.
 */
export function SmartImage({ alt, onError, className, ...props }: ImageProps) {
  const [failed, setFailed] = useState(false);
  const src = typeof props.src === "string" ? props.src : null;

  if (failed || (typeof props.src === "string" && !props.src)) {
    return <ImageFallback alt={alt} fill={Boolean(props.fill)} width={props.width} height={props.height} className={className} />;
  }

  const handleError: ImageProps["onError"] = (e) => {
    setFailed(true);
    onError?.(e);
  };
  const common = { alt, className, onError: handleError, ...props };
  if (src && isCloudinaryUrl(src)) return <Image {...common} loader={cloudinaryLoader} />;
  if (src && src.endsWith(".svg")) return <Image {...common} unoptimized />;
  return <Image {...common} />;
}

function ImageFallback({ alt, fill, width, height, className }: { alt: string; fill: boolean; width?: ImageProps["width"]; height?: ImageProps["height"]; className?: string }) {
  return (
    <span
      role="img"
      aria-label={alt || "Image unavailable"}
      className={cn(
        "bg-dots grid place-items-center overflow-hidden bg-paper text-muted",
        fill ? "absolute inset-0 h-full w-full" : "inline-grid",
        // object-* classes are meaningless here; keep rounding/borders from the caller.
        className?.replace(/\bobject-\S+/g, "").replace(/\b(transition|duration|group-hover:)\S*/g, ""),
      )}
      style={fill ? undefined : { width: Number(width) || undefined, height: Number(height) || undefined }}
    >
      <svg viewBox="0 0 64 48" className="h-1/3 max-h-16 w-auto min-w-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 6 C 22 4.5, 42 5.5, 60 5 C 60.6 18, 59.6 32, 60.2 43 C 42 43.6, 22 42.8, 4.4 43.2 C 3.6 30, 4.4 18, 4 6Z" />
        <path d="M10 36 L 24 22 L 34 31 L 42 24 L 54 36" />
        <circle cx="45" cy="14" r="4" />
        <path d="M6 44 L 58 4" strokeDasharray="3 4" opacity=".55" />
      </svg>
    </span>
  );
}
