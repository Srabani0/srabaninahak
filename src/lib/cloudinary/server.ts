import "server-only";

import { createHash } from "node:crypto";

/**
 * Minimal Cloudinary server helpers (no SDK): request signing and asset deletion.
 * The API secret never leaves the server — the browser uploads straight to Cloudinary
 * with a short-lived signature minted by an admin-only server action.
 */

export const UPLOAD_ROOT = "portfolio";

interface CloudinaryEnv {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export function cloudinaryEnv(): CloudinaryEnv | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

/** Cloudinary signature: SHA-1 of the alphabetically sorted params joined as a query string, plus the secret. */
export function signParams(params: Record<string, string | number>, apiSecret: string): string {
  const payload = Object.keys(params)
    .filter((k) => params[k] !== "" && params[k] !== undefined)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(payload + apiSecret).digest("hex");
}

export interface SignedUpload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

/** Folder names are restricted to a fixed set under the portfolio root. */
const FOLDERS = ["projects", "achievements", "experience", "ventures", "leadership", "creative", "blog", "documents", "testimonials", "site", "library"] as const;
export type UploadFolder = (typeof FOLDERS)[number];

export function isUploadFolder(value: unknown): value is UploadFolder {
  return typeof value === "string" && (FOLDERS as readonly string[]).includes(value);
}

export function signUpload(folder: UploadFolder): SignedUpload | null {
  const env = cloudinaryEnv();
  if (!env) return null;
  const timestamp = Math.floor(Date.now() / 1000);
  const fullFolder = `${UPLOAD_ROOT}/${folder}`;
  return {
    cloudName: env.cloudName,
    apiKey: env.apiKey,
    timestamp,
    folder: fullFolder,
    signature: signParams({ folder: fullFolder, timestamp }, env.apiSecret),
  };
}

/**
 * Deletes an asset. Uploads go through the "auto" endpoint, so a PDF is an "image" and a .docx is "raw";
 * when the type is unknown we try image first, then raw.
 */
export async function destroyAsset(publicId: string, resourceType?: "image" | "raw" | "video"): Promise<boolean> {
  const env = cloudinaryEnv();
  if (!env) return false;
  const types = resourceType ? [resourceType] : (["image", "raw"] as const);
  for (const type of types) {
    const timestamp = Math.floor(Date.now() / 1000);
    const body = new URLSearchParams({
      public_id: publicId,
      timestamp: String(timestamp),
      api_key: env.apiKey,
      invalidate: "true",
      signature: signParams({ public_id: publicId, timestamp, invalidate: "true" }, env.apiSecret),
    });
    try {
      const res = await fetch(`https://api.cloudinary.com/v1_1/${env.cloudName}/${type}/destroy`, { method: "POST", body });
      const json = (await res.json().catch(() => ({}))) as { result?: string };
      if (json.result === "ok") return true;
    } catch (error) {
      console.error("[cloudinary] destroy failed", error);
    }
  }
  return false;
}
