import { z } from "zod";

import { buildSchema, rowToValues, type FormValues } from "./fields";
import type { ResourceConfig } from "./resources";

/** Full form schema for a resource: its fields plus the publishing flags it supports. */
export function resourceSchema(config: ResourceConfig) {
  const extras: Record<string, z.ZodType> = {};
  if (config.visibility === "status") extras.status = z.enum(["draft", "published"]);
  else extras.isPublic = z.boolean();
  if (config.hasFeatured) extras.isFeatured = z.boolean();
  return buildSchema(config.sections, extras);
}

export function resourceValues(config: ResourceConfig, row: Record<string, unknown> | null): FormValues {
  const values = rowToValues(config.sections, row);
  if (config.visibility === "status") values.status = (row?.status as string | undefined) ?? "draft";
  else values.isPublic = row ? Boolean(row.isPublic) : true;
  if (config.hasFeatured) values.isFeatured = Boolean(row?.isFeatured);
  return values;
}
