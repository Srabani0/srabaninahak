/**
 * Gallery data shapes. Kept out of media-gallery.tsx ("use client") so server pages can call
 * toGalleryItems(): functions exported from a client module can't be invoked on the server.
 */

export interface GalleryItem {
  id: string;
  src: string;
  alt: string;
  width?: number | null;
  height?: number | null;
  caption?: string | null;
}

/** Adapts DB media rows to gallery items. */
export function toGalleryItems(rows: { id: string; url: string; altText: string; width: number | null; height: number | null; caption: string | null }[]): GalleryItem[] {
  return rows.map((m) => ({ id: m.id, src: m.url, alt: m.altText, width: m.width, height: m.height, caption: m.caption }));
}
