"use client";

import { useMemo, useState } from "react";

import { MediaGallery, type GalleryItem } from "@/components/content/media-gallery";
import { cn } from "@/lib/utils";

interface Album {
  id: string;
  title: string;
  description: string;
}

/** Album filter chips + masonry grid + lightbox. */
export function GalleryBrowser({ albums, photos }: { albums: Album[]; photos: (GalleryItem & { albumId: string })[] }) {
  const [albumId, setAlbumId] = useState<string>("");
  const items = useMemo(() => (albumId ? photos.filter((p) => p.albumId === albumId) : photos), [albumId, photos]);
  const album = albums.find((a) => a.id === albumId);

  return (
    <>
      <div role="group" aria-label="Filter by album" className="flex flex-wrap gap-2">
        {[{ id: "", title: "Everything" }, ...albums].map((a) => (
          <button
            key={a.id || "all"}
            type="button"
            aria-pressed={albumId === a.id}
            onClick={() => setAlbumId(a.id)}
            className={cn("rounded-full border-2 px-4 py-2 text-sm font-medium transition-colors", albumId === a.id ? "border-fg bg-fg text-bg" : "border-line hover:border-fg")}
          >
            {a.title}
            <span className="ml-2 font-mono text-[10px] opacity-60">{a.id ? photos.filter((p) => p.albumId === a.id).length : photos.length}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 min-h-6 font-hand text-xl text-accent-ink" aria-live="polite">
        {album?.description}
      </p>
      <MediaGallery key={albumId} items={items} className="mt-6" />
    </>
  );
}
