import type { ImageLoaderProps } from "next/image";

const CLOUDINARY_PREFIX = "https://res.cloudinary.com/";

export function isCloudinaryUrl(src: string): boolean {
  return src.startsWith(CLOUDINARY_PREFIX) && src.includes("/upload/");
}

/**
 * next/image loader that asks Cloudinary for the exact width, in the best format the browser
 * supports (f_auto → AVIF/WebP) at automatic quality. Existing transformations are preserved.
 */
export function cloudinaryLoader({ src, width, quality }: ImageLoaderProps): string {
  const [base, rest] = src.split("/upload/", 2) as [string, string];
  const transforms = ["f_auto", `q_${quality ?? "auto"}`, "c_limit", `w_${width}`, "dpr_1"].join(",");
  return `${base}/upload/${transforms}/${rest}`;
}

/** Thumbnail of a PDF's first page (Cloudinary renders PDFs as images). */
export function pdfPreviewUrl(pdfUrl: string, width = 800): string {
  if (!isCloudinaryUrl(pdfUrl)) return pdfUrl;
  const [base, rest] = pdfUrl.split("/upload/", 2) as [string, string];
  return `${base}/upload/pg_1,f_auto,q_auto,w_${width}/${rest.replace(/\.pdf$/i, ".jpg")}`;
}

export function isPdfUrl(url: string, format?: string | null): boolean {
  return format?.toLowerCase() === "pdf" || /\.pdf($|\?)/i.test(url);
}

/** URL that forces a download (Cloudinary fl_attachment); local files use the download attribute. */
export function downloadUrl(url: string): string {
  if (!isCloudinaryUrl(url)) return url;
  const [base, rest] = url.split("/upload/", 2) as [string, string];
  return `${base}/upload/fl_attachment/${rest}`;
}
