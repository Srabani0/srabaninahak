"use client";

import type { Media } from "@/db/schema";
import { registerUploadAction, signUploadAction, type UploadedAsset } from "@/lib/admin/media-actions";

import { isPastedFile } from "./paste";

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_FILE_BYTES = 20 * 1024 * 1024;

export class UploadError extends Error {}

/** "team-photo_final.JPG" → "Team photo final" — a starting point for alt text, never the final word. */
export function altFromFilename(name: string): string {
  // Clipboard files have generated names ("pasted-20261208-101500.png") — nothing to guess from.
  if (isPastedFile(name)) return "";
  const base = name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  return base ? base.charAt(0).toUpperCase() + base.slice(1) : "";
}

export function validateFile(file: File, kind: "image" | "file"): string | null {
  if (kind === "image" && !file.type.startsWith("image/")) return `${file.name} isn't an image`;
  const limit = kind === "image" ? MAX_IMAGE_BYTES : MAX_FILE_BYTES;
  if (file.size > limit) return `${file.name} is larger than ${Math.round(limit / 1024 / 1024)} MB`;
  return null;
}

interface CloudinaryResponse {
  secure_url: string;
  public_id: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
  resource_type: "image" | "raw" | "video";
  error?: { message: string };
}

/**
 * Uploads straight from the browser to Cloudinary with a server-minted signature (the API secret
 * never reaches the client), reports progress, then registers the file in the media library.
 */
/** Turns Cloudinary's raw errors into something the admin can act on. */
function explainCloudinaryError(status: number, message: string | undefined): string {
  const raw = message ?? "";
  if (/missing permissions/i.test(raw)) {
    return "Cloudinary refused the upload: this API key isn't allowed to create files. In Cloudinary → Settings → API Keys, use a key with the Master admin (or Admin) role and put it in CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET.";
  }
  if (/invalid signature/i.test(raw)) {
    return "Cloudinary rejected the signature — CLOUDINARY_API_SECRET doesn't match CLOUDINARY_API_KEY.";
  }
  if (/unknown api key|invalid api_key/i.test(raw) || status === 401) {
    return "Cloudinary doesn't recognise the API key — check CLOUDINARY_API_KEY and CLOUDINARY_CLOUD_NAME.";
  }
  return raw ? `Upload failed: ${raw.replace(/^\[[^\]]+\]\s*/, "")}` : `Upload failed (${status})`;
}

export async function uploadFile(
  file: File,
  folder: string,
  { onProgress, altText }: { onProgress?: (fraction: number) => void; altText?: string } = {},
): Promise<Media> {
  const signed = await signUploadAction(folder);
  if (!signed.ok) throw new UploadError(signed.error);
  const { cloudName, apiKey, timestamp, signature, folder: fullFolder } = signed.data;

  const body = new FormData();
  body.append("file", file);
  body.append("api_key", apiKey);
  body.append("timestamp", String(timestamp));
  body.append("signature", signature);
  body.append("folder", fullFolder);

  const result = await new Promise<CloudinaryResponse>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total);
    };
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText) as CloudinaryResponse;
        if (xhr.status >= 200 && xhr.status < 300 && json.secure_url) resolve(json);
        else reject(new UploadError(explainCloudinaryError(xhr.status, json.error?.message)));
      } catch {
        reject(new UploadError(`Upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new UploadError("Network error while uploading"));
    xhr.send(body);
  });

  const asset: UploadedAsset = {
    url: result.secure_url,
    publicId: result.public_id,
    altText: altText?.trim() || altFromFilename(file.name),
    width: result.width ?? null,
    height: result.height ?? null,
    format: result.format ?? file.name.split(".").pop()?.toLowerCase() ?? null,
    bytes: result.bytes ?? file.size,
    resourceType: result.resource_type,
  };
  const registered = await registerUploadAction(asset);
  if (!registered.ok) throw new UploadError(registered.error);
  onProgress?.(1);
  return registered.data;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
