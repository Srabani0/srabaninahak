import "server-only";

import { and, asc, eq } from "drizzle-orm";

import { db } from "@/db/client";
import * as s from "@/db/schema";
import type { ListRow } from "@/components/admin/resource-list";
import type { ResourceFormProps } from "@/components/admin/resource-form";
import { formatDate, formatMonthYear } from "@/lib/utils";

import { allFields, type Option } from "./fields";
import { RESOURCES, type ResourceKey } from "./resources";
import { resourceValues } from "./schema";
import { listOrder, relationOptions, TABLES } from "./server";

function formatSubtitle(name: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "";
  if (value instanceof Date) return formatDate(value);
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return formatMonthYear(value);
  if (name === "readingMinutes") return `${value} min read`;
  if (name === "proficiency") return `${value}/5`;
  if (typeof value === "string") return value.replace(/_/g, " ");
  return String(value);
}

export async function loadList(key: ResourceKey): Promise<ListRow[]> {
  const config = RESOURCES[key];
  const rows = (await db
    .select()
    .from(TABLES[key])
    .orderBy(...listOrder(key))) as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r[config.titleField] ?? "Untitled"),
    subtitle: config.subtitleFields
      .map((f) => formatSubtitle(f, r[f]))
      .filter(Boolean)
      .join(" · "),
    thumb: config.thumbField ? ((r[config.thumbField] as string | null) ?? null) : null,
    slug: (r.slug as string | undefined) ?? null,
    live: config.visibility === "status" ? r.status === "published" : Boolean(r.isPublic),
    featured: Boolean(r.isFeatured),
    updatedAt: (r.updatedAt as Date).toISOString(),
  }));
}

/** Everything the editor needs. Returns null when the id doesn't exist. */
export async function loadEditor(key: ResourceKey, id: string | null): Promise<Omit<ResourceFormProps, "resourceKey"> | null> {
  const config = RESOURCES[key];
  const table = TABLES[key];

  let row: Record<string, unknown> | null = null;
  if (id) {
    const [found] = (await db.select().from(table).where(eq(table.id, id)).limit(1)) as Record<string, unknown>[];
    if (!found) return null;
    row = { ...found };
  }

  const relationFields = allFields(config.sections).filter((f) => f.kind === "relation");
  const [options, joins, media] = await Promise.all([
    Promise.all(relationFields.map(async (f) => [f.name, await relationOptions(f.kind === "relation" ? f.source : "skills")] as const)),
    id && key === "projects"
      ? db.select({ v: s.projectSkills.skillId }).from(s.projectSkills).where(eq(s.projectSkills.projectId, id))
      : id && key === "achievements"
        ? db.select({ v: s.achievementProjects.projectId }).from(s.achievementProjects).where(eq(s.achievementProjects.achievementId, id))
        : Promise.resolve([]),
    id && config.mediaEntity
      ? db
          .select()
          .from(s.media)
          .where(and(eq(s.media.entityType, config.mediaEntity), eq(s.media.entityId, id)))
          .orderBy(asc(s.media.sortOrder), asc(s.media.createdAt))
      : Promise.resolve([]),
  ]);

  if (row && key === "projects") row.skillIds = joins.map((j) => j.v);
  if (row && key === "achievements") row.projectIds = joins.map((j) => j.v);

  return {
    id,
    initial: resourceValues(config, row),
    relationOptions: Object.fromEntries(options) as Record<string, Option[]>,
    slug: (row?.slug as string | undefined) ?? null,
    updatedAt: row?.updatedAt instanceof Date ? row.updatedAt.toISOString() : null,
    media,
  };
}
