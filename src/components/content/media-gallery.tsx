"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useRef, useState } from "react";

import { Modal } from "@/components/ui/modal";
import { SmartImage } from "@/components/ui/smart-image";
import { cn } from "@/lib/utils";

import type { GalleryItem } from "./gallery-items";

export type { GalleryItem } from "./gallery-items";

interface MediaGalleryProps {
  items: GalleryItem[];
  layout?: "masonry" | "grid";
  className?: string;
}

/** Thumbnails (masonry or grid) that open a full-screen lightbox. */
export function MediaGallery({ items, layout = "masonry", className }: MediaGalleryProps) {
  const [index, setIndex] = useState<number | null>(null);
  if (items.length === 0) return null;

  return (
    <>
      <ul className={cn(layout === "masonry" ? "columns-1 gap-5 sm:columns-2 lg:columns-3 [&>li]:mb-5" : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3", className)}>
        {items.map((item, i) => (
          <li key={item.id} className="break-inside-avoid">
            <button
              type="button"
              data-cursor="View"
              onClick={() => setIndex(i)}
              className="group relative block w-full overflow-hidden rounded-2xl border-2 border-fg/80 bg-surface text-left"
              aria-label={`Open image: ${item.alt}`}
            >
              <SmartImage
                src={item.src}
                alt={item.alt}
                width={item.width ?? 1200}
                height={item.height ?? 900}
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className={cn("h-auto w-full transition-transform duration-700 ease-out-expo group-hover:scale-[1.04]", layout === "grid" && "aspect-[4/3] object-cover")}
              />
              {item.caption && (
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-10 text-sm text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  {item.caption}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <Lightbox items={items} index={index} onIndexChange={setIndex} />
    </>
  );
}

interface LightboxProps {
  items: GalleryItem[];
  index: number | null;
  onIndexChange: (index: number | null) => void;
}

/** Full-screen viewer: ←/→ keys, swipe, Esc, focus trap (via Modal). */
export function Lightbox({ items, index, onIndexChange }: LightboxProps) {
  const swipeStart = useRef<number | null>(null);
  const count = items.length;
  const go = useCallback(
    (delta: number) => {
      if (index === null) return;
      onIndexChange((index + delta + count) % count);
    },
    [index, count, onIndexChange],
  );
  const item = index !== null ? items[index] : undefined;

  return (
    <Modal
      open={item !== undefined}
      onClose={() => onIndexChange(null)}
      label="Image viewer"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      {item && (
        <>
          <div
            className="relative flex-1 touch-pan-y select-none"
            onPointerDown={(e) => {
              swipeStart.current = e.clientX;
            }}
            onPointerUp={(e) => {
              if (swipeStart.current === null) return;
              const dx = e.clientX - swipeStart.current;
              swipeStart.current = null;
              if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            }}
          >
            <SmartImage key={item.id} src={item.src} alt={item.alt} fill sizes="100vw" className="animate-[fade-in_0.3s_ease-out] object-contain p-4 sm:p-14" priority />
          </div>
          <div className="flex items-center justify-between gap-4 px-5 pb-5 sm:px-8">
            <p className="font-mono text-xs opacity-70" aria-live="polite">
              {(index ?? 0) + 1} / {count}
            </p>
            <p className="line-clamp-2 flex-1 text-center text-sm opacity-90">{item.caption ?? item.alt}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => go(-1)} aria-label="Previous image" disabled={count < 2} className="grid size-11 place-items-center rounded-full border-2 border-current/40 hover:border-current disabled:opacity-30">
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <button type="button" onClick={() => go(1)} aria-label="Next image" disabled={count < 2} className="grid size-11 place-items-center rounded-full border-2 border-current/40 hover:border-current disabled:opacity-30">
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </div>
          </div>
        </>
      )}
    </Modal>
  );
}
