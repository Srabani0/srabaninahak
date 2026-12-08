"use server";

import { and, desc, eq, isNull, max, ne } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { z } from "zod";

import { db } from "@/db/client";
import { media, mediaEntity, type Media } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/server";
import { destroyAsset, isUploadFolder, signUpload, type SignedUpload } from "@/lib/cloudinary/server";

import type { ActionResult } from "./actions";
import { RESOURCES, type ResourceKey } from "./resources";
import { assetUsage, revalidatePublic } from "./server";

/**
 * Media model:
 * - Every upload is registered once in the library (a media row with no entity).
 * - Attaching a photo to a project/album/… adds a second row pointing at the same asset.
 * - Removing it from an entity, or deleting the entity, only drops that row.
 * - Files are deleted from Cloudinary only from the library, and only when nothing uses them.
 */

type Batch = [BatchItem<"pg">, ...BatchItem<"pg">[]];

const uploadedSchema = z.object({
  url: z.url().max(2000),
  publicId: z.string().max(300).nullable(),
  altText: z.string().trim().max(300),
  caption: z.string().trim().max(500).nullable().optional(),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  format: z.string().max(20).nullable().optional(),
  bytes: z.number().int().nonnegative().nullable().optional(),
  resourceType: z.enum(["image", "raw", "video"]),
});
export type UploadedAsset = z.infer<typeof uploadedSchema>;

const uuid = z.uuid();

function resourceForEntity(entity: string): ResourceKey | undefined {
  return (Object.values(RESOURCES).find((r) => r.mediaEntity === entity)?.key) ?? undefined;
}

export async function signUploadAction(folder: string): Promise<ActionResult<SignedUpload>> {
  await requireAdmin();
  if (!isUploadFolder(folder)) return { ok: false, error: "Invalid upload folder" };
  const signed = signUpload(folder);
  if (!signed) {
    return { ok: false, error: "Uploads aren't configured yet — add the CLOUDINARY_* keys to your environment, or paste an image URL instead." };
  }
  return { ok: true, data: signed };
}

/** Registers a fresh upload in the library. Returns the library row. */
export async function registerUploadAction(input: UploadedAsset): Promise<ActionResult<Media>> {
  await requireAdmin();
  const parsed = uploadedSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Upload details were invalid" };
  const d = parsed.data;
  const [row] = await db
    .insert(media)
    .values({ ...d, caption: d.caption ?? null, altText: d.altText || "Untitled upload", entityType: null, entityId: null })
    .returning();
  return { ok: true, data: row! };
}

const attachSchema = z.object({
  entityType: z.enum(mediaEntity.enumValues),
  entityId: uuid,
  items: z.array(uploadedSchema.extend({ altText: z.string().trim().min(1, "Every photo needs alt text").max(300) })).min(1).max(50),
});

/** Adds photos to an entity's gallery (alt text required for each). */
export async function attachMediaAction(input: z.input<typeof attachSchema>): Promise<ActionResult<Media[]>> {
  await requireAdmin();
  const parsed = attachSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid photos" };
  const { entityType, entityId, items } = parsed.data;

  const [{ last } = { last: -1 }] = await db
    .select({ last: max(media.sortOrder) })
    .from(media)
    .where(and(eq(media.entityType, entityType), eq(media.entityId, entityId)));
  const start = (Number(last) || 0) + 1;

  const rows = await db
    .insert(media)
    .values(items.map((item, i) => ({ ...item, caption: item.caption || null, entityType, entityId, sortOrder: start + i })))
    .returning();

  const key = resourceForEntity(entityType);
  revalidatePublic(key);
  return { ok: true, data: rows, message: `${rows.length} photo${rows.length === 1 ? "" : "s"} added` };
}

const updateSchema = z.object({
  id: uuid,
  altText: z.string().trim().min(1, "Alt text is required").max(300),
  caption: z.string().trim().max(500),
});

export async function updateMediaAction(input: z.input<typeof updateSchema>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid details" };
  const [row] = await db
    .update(media)
    .set({ altText: parsed.data.altText, caption: parsed.data.caption || null })
    .where(eq(media.id, parsed.data.id))
    .returning({ entityType: media.entityType });
  if (!row) return { ok: false, error: "That file no longer exists" };
  revalidatePublic(row.entityType ? resourceForEntity(row.entityType) : undefined);
  return { ok: true, data: undefined, message: "Details saved" };
}

export async function reorderMediaAction(ids: string[]): Promise<ActionResult> {
  await requireAdmin();
  const parsed = z.array(uuid).min(1).max(200).safeParse(ids);
  if (!parsed.success) return { ok: false, error: "Invalid order" };
  const updates = parsed.data.map((id, index) => db.update(media).set({ sortOrder: index }).where(eq(media.id, id)));
  await db.batch(updates as unknown as Batch);
  const [first] = await db.select({ entityType: media.entityType }).from(media).where(eq(media.id, parsed.data[0]!)).limit(1);
  revalidatePublic(first?.entityType ? resourceForEntity(first.entityType) : undefined);
  return { ok: true, data: undefined, message: "Order saved" };
}

/** Removes a photo from an entity's gallery. The file stays in the library. */
export async function detachMediaAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid photo" };
  const [row] = await db.delete(media).where(eq(media.id, id)).returning({ entityType: media.entityType });
  revalidatePublic(row?.entityType ? resourceForEntity(row.entityType) : undefined);
  return { ok: true, data: undefined, message: "Photo removed" };
}

/** Library items, newest first. */
export async function listLibraryAction(kind: "image" | "file" | "all" = "all"): Promise<ActionResult<Media[]>> {
  await requireAdmin();
  const rows = await db
    .select()
    .from(media)
    .where(isNull(media.entityType))
    .orderBy(desc(media.createdAt))
    .limit(300);
  const filtered =
    kind === "all" ? rows : rows.filter((r) => (kind === "image" ? isImage(r) : !isImage(r)));
  return { ok: true, data: filtered };
}

function isImage(m: Pick<Media, "resourceType" | "format">) {
  return m.resourceType === "image" && m.format?.toLowerCase() !== "pdf";
}

/** Deletes a library file — refused while anything still uses it. */
export async function deleteLibraryMediaAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid file" };
  const [row] = await db.select().from(media).where(eq(media.id, id)).limit(1);
  if (!row) return { ok: false, error: "That file no longer exists" };

  if (row.publicId) {
    const usage = await assetUsage(row.publicId, row.id);
    if (usage.length) {
      const list = usage.slice(0, 3).join(", ") + (usage.length > 3 ? ` and ${usage.length - 3} more` : "");
      return { ok: false, error: `Still in use by ${list}. Remove it there first.` };
    }
  }

  await db.delete(media).where(eq(media.id, id));
  if (row.publicId) {
    const [twin] = await db
      .select({ id: media.id })
      .from(media)
      .where(and(eq(media.publicId, row.publicId), ne(media.id, id)))
      .limit(1);
    if (!twin) await destroyAsset(row.publicId, row.resourceType);
  }
  return { ok: true, data: undefined, message: "File deleted" };
}
