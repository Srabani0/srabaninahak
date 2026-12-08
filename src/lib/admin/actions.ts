"use server";

import { and, eq, inArray, isNull, min, ne } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";

import { db } from "@/db/client";
import * as s from "@/db/schema";
import { requireAdmin } from "@/lib/auth/server";
import { readingMinutes } from "@/lib/rich-text";
import type { RichTextDoc } from "@/types/content";

import { allFields, flattenIssues, valuesToRow } from "./fields";
import { isResourceKey, RESOURCES, type ResourceKey } from "./resources";
import { resourceSchema } from "./schema";
import { column, revalidatePublic, TABLES } from "./server";

export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

type Batch = [BatchItem<"pg">, ...BatchItem<"pg">[]];

function assertKey(key: string): ResourceKey {
  if (!isResourceKey(key)) throw new Error("Unknown resource");
  return key;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fail(error: string, fieldErrors?: Record<string, string>): ActionResult<never> {
  return { ok: false, error, fieldErrors };
}

/* ───────────────────────── Save ───────────────────────── */

export async function saveResourceAction(
  rawKey: string,
  id: string | null,
  input: unknown,
): Promise<ActionResult<{ id: string; slug: string | null }>> {
  await requireAdmin();
  const key = assertKey(rawKey);
  if (id !== null && !UUID.test(id)) return fail("Invalid item");
  const config = RESOURCES[key];
  const table = TABLES[key];

  const parsed = resourceSchema(config).safeParse(input);
  if (!parsed.success) return fail("Please fix the highlighted fields.", flattenIssues(parsed.error.issues));
  const values = parsed.data as Record<string, unknown>;

  const { row, relations } = valuesToRow(config.sections, values);
  if (config.visibility === "status") row.status = values.status;
  else row.isPublic = values.isPublic;
  if (config.hasFeatured) row.isFeatured = values.isFeatured;

  /* Per-type rules */
  if ("startDate" in row && "endDate" in row && row.startDate && row.endDate && String(row.endDate) < String(row.startDate)) {
    return fail("Please fix the highlighted fields.", { endDate: "End date can't be before the start date" });
  }
  if (key === "experiences" && row.isCurrent) row.endDate = null;
  if (key === "blog") row.readingMinutes = readingMinutes(row.content as RichTextDoc | null);

  /* Unique slug */
  const hasSlug = allFields(config.sections).some((f) => f.kind === "slug");
  const slugCol = column(table, "slug");
  if (hasSlug && slugCol) {
    const [clash] = await db
      .select({ id: table.id })
      .from(table)
      .where(id ? and(eq(slugCol, row.slug as string), ne(table.id, id)) : eq(slugCol, row.slug as string))
      .limit(1);
    if (clash) return fail("Please fix the highlighted fields.", { slug: "Another item already uses this slug" });
  }
  if (key === "skills") {
    const [clash] = await db
      .select({ id: s.skills.id })
      .from(s.skills)
      .where(id ? and(eq(s.skills.name, row.name as string), ne(s.skills.id, id)) : eq(s.skills.name, row.name as string))
      .limit(1);
    if (clash) return fail("Please fix the highlighted fields.", { name: "A skill with this name already exists" });
  }

  /* Blog: first publish stamps publishedAt */
  let existing: Record<string, unknown> | undefined;
  if (id) {
    [existing] = (await db.select().from(table).where(eq(table.id, id)).limit(1)) as Record<string, unknown>[];
    if (!existing) return fail("This item no longer exists.");
  }
  if (key === "blog" && row.status === "published" && !existing?.publishedAt) row.publishedAt = new Date();

  const itemId = id ?? crypto.randomUUID();
  const statements: BatchItem<"pg">[] = [];

  if (id) {
    statements.push(db.update(table).set(row).where(eq(table.id, id)));
  } else {
    // New items go to the top of manually-ordered lists.
    const [{ first } = { first: 0 }] = await db.select({ first: min(table.sortOrder) }).from(table);
    statements.push(db.insert(table).values({ ...row, id: itemId, sortOrder: (Number(first) || 0) - 1 }));
  }

  if (key === "projects" && relations.skillIds) {
    statements.push(db.delete(s.projectSkills).where(eq(s.projectSkills.projectId, itemId)));
    if (relations.skillIds.length) {
      statements.push(db.insert(s.projectSkills).values(relations.skillIds.map((skillId) => ({ projectId: itemId, skillId }))));
    }
  }
  if (key === "achievements" && relations.projectIds) {
    statements.push(db.delete(s.achievementProjects).where(eq(s.achievementProjects.achievementId, itemId)));
    if (relations.projectIds.length) {
      statements.push(
        db.insert(s.achievementProjects).values(relations.projectIds.map((projectId) => ({ achievementId: itemId, projectId }))),
      );
    }
  }

  try {
    await db.batch(statements as Batch);
  } catch (error) {
    console.error("[admin] save failed", error);
    return fail("Couldn't save — the database rejected the change. Check related items still exist and try again.");
  }

  revalidatePublic(key);
  return {
    ok: true,
    data: { id: itemId, slug: (row.slug as string | undefined) ?? null },
    message: id ? `${config.singular} saved` : `${config.singular} created`,
  };
}

/* ───────────────────────── Delete / reorder / toggle ───────────────────────── */

export async function deleteResourceAction(rawKey: string, id: string): Promise<ActionResult> {
  await requireAdmin();
  const key = assertKey(rawKey);
  if (!UUID.test(id)) return fail("Invalid item");
  const config = RESOURCES[key];
  const table = TABLES[key];

  const statements: BatchItem<"pg">[] = [];
  // Gallery rows go with the entity; the uploaded files stay in the media library.
  if (config.mediaEntity) {
    statements.push(db.delete(s.media).where(and(eq(s.media.entityType, config.mediaEntity), eq(s.media.entityId, id))));
  }
  statements.push(db.delete(table).where(eq(table.id, id)));
  await db.batch(statements as Batch);

  revalidatePublic(key);
  return { ok: true, data: undefined, message: `${config.singular} deleted` };
}

export async function reorderResourceAction(rawKey: string, ids: string[]): Promise<ActionResult> {
  await requireAdmin();
  const key = assertKey(rawKey);
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500 || !ids.every((i) => UUID.test(i))) return fail("Invalid order");
  const table = TABLES[key];
  await db.batch(ids.map((itemId, index) => db.update(table).set({ sortOrder: index }).where(eq(table.id, itemId))) as unknown as Batch);
  revalidatePublic(key);
  return { ok: true, data: undefined, message: "Order saved" };
}

export type ToggleField = "status" | "isFeatured" | "isPublic";

export async function toggleResourceAction(rawKey: string, id: string, field: ToggleField, value: boolean): Promise<ActionResult> {
  await requireAdmin();
  const key = assertKey(rawKey);
  if (!UUID.test(id)) return fail("Invalid item");
  const config = RESOURCES[key];
  const table = TABLES[key];

  let patch: Record<string, unknown>;
  if (field === "status" && config.visibility === "status") {
    patch = { status: value ? "published" : "draft" };
    if (key === "blog" && value) {
      const [post] = await db.select({ publishedAt: s.blogPosts.publishedAt }).from(s.blogPosts).where(eq(s.blogPosts.id, id)).limit(1);
      if (post && !post.publishedAt) patch.publishedAt = new Date();
    }
  } else if (field === "isFeatured" && config.hasFeatured) {
    patch = { isFeatured: value };
  } else if (field === "isPublic" && config.visibility === "isPublic") {
    patch = { isPublic: value };
  } else {
    return fail("Not supported");
  }

  await db.update(table).set(patch).where(eq(table.id, id));
  revalidatePublic(key);
  return { ok: true, data: undefined };
}

/** Bulk publish / unpublish / delete from the list view. */
export async function bulkResourceAction(rawKey: string, ids: string[], op: "publish" | "unpublish" | "delete"): Promise<ActionResult> {
  await requireAdmin();
  const key = assertKey(rawKey);
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 200 || !ids.every((i) => UUID.test(i))) return fail("Nothing selected");
  const config = RESOURCES[key];
  const table = TABLES[key];

  if (op === "delete") {
    const statements: BatchItem<"pg">[] = [];
    if (config.mediaEntity) {
      statements.push(db.delete(s.media).where(and(eq(s.media.entityType, config.mediaEntity), inArray(s.media.entityId, ids))));
    }
    statements.push(db.delete(table).where(inArray(table.id, ids)));
    await db.batch(statements as Batch);
  } else if (config.visibility === "status") {
    const publish = op === "publish";
    await db.update(table).set({ status: publish ? "published" : "draft" }).where(inArray(table.id, ids));
    if (key === "blog" && publish) {
      await db
        .update(s.blogPosts)
        .set({ publishedAt: new Date() })
        .where(and(inArray(s.blogPosts.id, ids), isNull(s.blogPosts.publishedAt)));
    }
  } else {
    await db.update(table).set({ isPublic: op === "publish" }).where(inArray(table.id, ids));
  }

  revalidatePublic(key);
  const n = ids.length;
  const noun = n === 1 ? config.singular.toLowerCase() : config.label.toLowerCase();
  return { ok: true, data: undefined, message: `${n} ${noun} ${op === "delete" ? "deleted" : op === "publish" ? "published" : "unpublished"}` };
}
