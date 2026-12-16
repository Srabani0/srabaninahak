"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";

import { Modal } from "@/components/ui/modal";
import { SmartImage } from "@/components/ui/smart-image";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

import type { GalleryItem } from "./gallery-items";

export type { GalleryItem } from "./gallery-items";

interface MediaGalleryProps {
  items: GalleryItem[];
  className?: string;
}

const ratioOf = (i: GalleryItem) => (i.width && i.height ? i.width / i.height : 4 / 3);

/** Columns on phones, from sm and from lg, chosen so rows fill up for the number and shape of images. */
function columnsFor(items: GalleryItem[]): [base: 1 | 2, sm: 1 | 2 | 3, lg: 1 | 2 | 3 | 4] {
  const n = items.length;
  if (n === 1) return [1, 1, 1];
  const portrait = items.filter((i) => ratioOf(i) < 0.9).length > n / 2;
  if (portrait) return [2, n === 2 || n === 4 ? 2 : 3, n === 2 ? 2 : n === 4 ? 4 : 3];
  return [1, 2, n === 2 || n === 4 ? 2 : 3];
}

const SM_COLS = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3" } as const;
const LG_COLS = { 1: "", 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" } as const;

/** Puts each image into the shortest column so far: no holes between images of different heights. */
function pack(items: GalleryItem[], count: number): GalleryItem[][] {
  const columns = Array.from({ length: count }, () => ({ height: 0, items: [] as GalleryItem[] }));
  for (const item of items) {
    const shortest = columns.reduce((a, b) => (b.height < a.height - 0.01 ? b : a));
    shortest.items.push(item);
    shortest.height += 1 / ratioOf(item) + (item.caption ? 0.15 : 0.05);
  }
  return columns.map((c) => c.items);
}

const noop = () => () => {};

/**
 * Thumbnails that fill each row from left to right and open a full-screen lightbox. Images of
 * different heights are packed into columns once the page is interactive.
 */
export function MediaGallery({ items, className }: MediaGalleryProps) {
  const [index, setIndex] = useState<number | null>(null);
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const isSm = useMediaQuery("(min-width: 640px)");
  const isLg = useMediaQuery("(min-width: 1024px)");
  if (items.length === 0) return null;

  const [base, sm, lg] = columnsFor(items);
  const ratios = items.map(ratioOf);
  const mixed = Math.max(...ratios) / Math.min(...ratios) > 1.15;
  const columns = isLg ? lg : isSm ? sm : base;
  const portrait = ratios[0]! < 0.9;

  const thumb = (item: GalleryItem) => (
    <li key={item.id}>
      <button
        type="button"
        data-cursor="View"
        onClick={() => setIndex(items.indexOf(item))}
        className="group relative block w-full overflow-hidden rounded-2xl border-2 border-fg/80 bg-surface text-left"
        aria-label={`Open image: ${item.alt}`}
      >
        <SmartImage
          src={item.src}
          alt={item.alt}
          width={item.width ?? 1200}
          height={item.height ?? 900}
          sizes={`(min-width: 1024px) ${Math.round(100 / lg)}vw, (min-width: 640px) ${Math.round(100 / sm)}vw, ${Math.round(100 / base)}vw`}
          className="h-auto w-full transition-transform duration-700 ease-out-expo group-hover:scale-[1.04]"
        />
      </button>
      {item.caption && <p className="mt-2 text-sm text-muted">{item.caption}</p>}
    </li>
  );

  return (
    <>
      <div className={cn(items.length === 1 && (portrait ? "max-w-sm" : "max-w-4xl"), items.length === 2 && portrait && "max-w-3xl", className)}>
        {hydrated && mixed && columns > 1 ? (
          <div className="flex items-start gap-4 sm:gap-5">
            {pack(items, columns).map((column, i) => (
              <ul key={i} className="min-w-0 flex-1 space-y-4 sm:space-y-5">
                {column.map(thumb)}
              </ul>
            ))}
          </div>
        ) : (
          <ul className={cn("grid items-start gap-4 sm:gap-5", base === 2 && "grid-cols-2", SM_COLS[sm], LG_COLS[lg])}>{items.map(thumb)}</ul>
        )}
      </div>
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
