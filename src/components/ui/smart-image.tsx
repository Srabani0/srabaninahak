"use client";

import Image, { type ImageProps } from "next/image";

import { cloudinaryLoader, isCloudinaryUrl } from "@/lib/cloudinary/loader";

/**
 * next/image that routes Cloudinary URLs through the Cloudinary loader (responsive AVIF/WebP)
 * and serves local SVG placeholders as-is.
 */
export function SmartImage({ alt, ...props }: ImageProps) {
  const src = typeof props.src === "string" ? props.src : null;
  if (src && isCloudinaryUrl(src)) return <Image alt={alt} loader={cloudinaryLoader} {...props} />;
  if (src && src.endsWith(".svg")) return <Image alt={alt} unoptimized {...props} />;
  return <Image alt={alt} {...props} />;
}
