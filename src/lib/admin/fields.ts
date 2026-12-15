import { z } from "zod";

import type { RichTextDoc } from "@/types/content";

/**
 * Declarative field definitions shared by the admin form (client) and the server actions.
 * One definition drives the input that's rendered, the Zod schema both sides validate with,
 * and the mapping between a DB row and form values. Keep this module free of server imports.
 */

export interface Option {
  value: string;
  label: string;
}

interface Base {
  name: string;
  label: string;
  help?: string;
  /** Full-width in the two-column grid. Rich text, repeaters and media are always full-width. */
  full?: boolean;
}

export type SubField =
  | (Base & { kind: "text" | "url" | "textarea"; required?: boolean; max?: number; placeholder?: string })
  | (Base & { kind: "number"; min?: number; max?: number; required?: boolean })
  | (Base & { kind: "boolean" })
  | (Base & { kind: "select"; options: Option[] })
  | (Base & { kind: "tags"; placeholder?: string })
  | (Base & { kind: "image"; folder: string });

export type Field =
  | (Base & { kind: "text"; required?: boolean; max?: number; placeholder?: string; nullable?: boolean })
  | (Base & { kind: "textarea"; required?: boolean; max?: number; rows?: number; placeholder?: string; nullable?: boolean })
  | (Base & { kind: "url"; required?: boolean; placeholder?: string; nullable?: boolean })
  | (Base & { kind: "email"; required?: boolean })
  | (Base & { kind: "slug"; from: string; prefix: string })
  | (Base & { kind: "date"; required?: boolean })
  | (Base & { kind: "number"; min?: number; max?: number; required?: boolean; nullable?: boolean })
  | (Base & { kind: "boolean"; description?: string })
  | (Base & { kind: "select"; options: Option[]; required?: boolean })
  | (Base & { kind: "color" })
  | (Base & { kind: "tags"; placeholder?: string; max?: number })
  | (Base & { kind: "lines"; placeholder?: string; rows?: number })
  | (Base & { kind: "richtext"; placeholder?: string })
  | (Base & {
      kind: "image";
      folder: string;
      columns: { url: string; publicId: string; alt?: string };
      required?: boolean;
    })
  | (Base & {
      kind: "file";
      folder: string;
      accept: string;
      columns: { url: string; publicId: string; format?: string };
      required?: boolean;
    })
  | (Base & { kind: "repeater"; itemLabel: string; fields: SubField[]; max?: number })
  | (Base & { kind: "group"; fields: SubField[]; nullable?: boolean })
  | (Base & { kind: "relation"; source: "skills" | "projects" });

export interface Section {
  title: string;
  description?: string;
  fields: Field[];
}

export interface ImageValue {
  url: string;
  publicId: string | null;
  alt: string;
}
export interface FileValue {
  url: string;
  publicId: string | null;
  format: string | null;
}

export type FormValues = Record<string, unknown>;

/* ───────────────────────── Validation ───────────────────────── */

const SAFE_URL = /^(https?:\/\/|mailto:|tel:|\/)/i;

const urlString = (required: boolean | undefined) =>
  z
    .string()
    .trim()
    .max(2000)
    .refine((v) => (required ? v.length > 0 : true), "Required")
    .refine((v) => v === "" || (SAFE_URL.test(v) && !/\s/.test(v)), "Enter a full URL (https://…) or a path starting with /");

const textString = (label: string, required?: boolean, max = 10_000) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer`)
    .refine((v) => (required ? v.length > 0 : true), `${label} is required`);

const richTextSchema = z.custom<RichTextDoc | null>(
  (v) => v === null || (typeof v === "object" && v !== null && (v as { type?: unknown }).type === "doc"),
  "Invalid rich text",
);

function subFieldSchema(f: SubField): z.ZodType {
  switch (f.kind) {
    case "text":
    case "textarea":
      return textString(f.label, f.required, f.max ?? 2000);
    case "url":
      return urlString(f.required);
    case "number":
      return z.coerce.number({ message: `${f.label} must be a number` }).min(f.min ?? -1e9).max(f.max ?? 1e9);
    case "boolean":
      return z.boolean();
    case "select":
      return z.enum(f.options.map((o) => o.value) as [string, ...string[]]);
    case "tags":
      return z.array(z.string().trim().min(1).max(80)).max(50);
    case "image":
      return z
        .object({ url: z.string().trim().max(2000), publicId: z.string().nullable(), alt: z.string().trim().max(300) })
        .superRefine((v, ctx) => {
          if (v.url && !SAFE_URL.test(v.url)) ctx.addIssue({ code: "custom", message: "Invalid image URL", path: ["url"] });
          if (v.url && !v.alt) ctx.addIssue({ code: "custom", message: "Alt text is required — describe the image for screen readers", path: ["alt"] });
        });
  }
}

function fieldSchema(f: Field): z.ZodType {
  switch (f.kind) {
    case "text":
    case "textarea":
      return textString(f.label, f.required, f.max);
    case "url":
      return urlString(f.required);
    case "email":
      return z
        .string()
        .trim()
        .max(320)
        .refine((v) => (f.required ? v.length > 0 : true), `${f.label} is required`)
        .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email");
    case "slug":
      return z
        .string()
        .trim()
        .min(1, "Slug is required")
        .max(200)
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single dashes");
    case "date":
      return z
        .string()
        .refine((v) => (f.required ? v.length > 0 : true), `${f.label} is required`)
        .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Use a valid date");
    case "number": {
      const n = z.coerce
        .number({ message: `${f.label} must be a number` })
        .int()
        .min(f.min ?? -1e9, `Minimum is ${f.min}`)
        .max(f.max ?? 1e9, `Maximum is ${f.max}`);
      // Nullable numbers stay empty in the form ("") and become NULL in the database.
      return f.nullable ? z.union([z.literal(""), n]) : n;
    }
    case "boolean":
      return z.boolean();
    case "select":
      return z.enum(f.options.map((o) => o.value) as [string, ...string[]], { message: `Choose a ${f.label.toLowerCase()}` });
    case "color":
      return z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex colour like #FF5A3C");
    case "tags":
      return z.array(z.string().trim().min(1).max(80)).max(f.max ?? 40);
    case "lines":
      return z.array(z.string().trim().min(1).max(500)).max(60);
    case "richtext":
      return richTextSchema;
    case "image":
      return z
        .object({ url: z.string().trim().max(2000), publicId: z.string().nullable(), alt: z.string().trim().max(300) })
        .superRefine((v, ctx) => {
          if (f.required && !v.url) ctx.addIssue({ code: "custom", message: `${f.label} is required`, path: ["url"] });
          if (v.url && !SAFE_URL.test(v.url)) ctx.addIssue({ code: "custom", message: "Invalid image URL", path: ["url"] });
          if (v.url && f.columns.alt && !v.alt) ctx.addIssue({ code: "custom", message: "Alt text is required — describe the image for screen readers", path: ["alt"] });
        });
    case "file":
      return z
        .object({ url: z.string().trim().max(2000), publicId: z.string().nullable(), format: z.string().nullable() })
        .superRefine((v, ctx) => {
          if (f.required && !v.url) ctx.addIssue({ code: "custom", message: `${f.label} is required`, path: ["url"] });
          if (v.url && !SAFE_URL.test(v.url)) ctx.addIssue({ code: "custom", message: "Invalid file URL", path: ["url"] });
        });
    case "repeater":
      return z.array(z.object(Object.fromEntries(f.fields.map((sf) => [sf.name, subFieldSchema(sf)])))).max(f.max ?? 50);
    case "group":
      return z.object(Object.fromEntries(f.fields.map((sf) => [sf.name, subFieldSchema(sf)])));
    case "relation":
      return z.array(z.uuid()).max(200);
  }
}

export function allFields(sections: Section[]): Field[] {
  return sections.flatMap((s) => s.fields);
}

/** Zod object schema for a set of sections (plus publishing flags when present). */
export function buildSchema(sections: Section[], extras: Record<string, z.ZodType> = {}) {
  return z.object({
    ...Object.fromEntries(allFields(sections).map((f) => [f.name, fieldSchema(f)])),
    ...extras,
  });
}

/* ───────────────────────── Row ↔ form values ───────────────────────── */

type Row = Record<string, unknown>;

const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));

function emptySub(f: SubField): unknown {
  switch (f.kind) {
    case "number":
      return 0;
    case "boolean":
      return false;
    case "select":
      return f.options[0]?.value ?? "";
    case "tags":
      return [];
    case "image":
      return { url: "", publicId: null, alt: "" } satisfies ImageValue;
    default:
      return "";
  }
}

export function emptyRepeaterItem(fields: SubField[]): Row {
  return Object.fromEntries(fields.map((sf) => [sf.name, emptySub(sf)]));
}

function subFromStored(f: SubField, v: unknown): unknown {
  if (v === undefined || v === null) return emptySub(f);
  if (f.kind === "number") return typeof v === "number" ? v : Number(v) || 0;
  if (f.kind === "boolean") return Boolean(v);
  if (f.kind === "tags") return Array.isArray(v) ? v.map(String) : [];
  if (f.kind === "image") {
    const img = v as Partial<ImageValue>;
    return { url: str(img.url), publicId: img.publicId ?? null, alt: str(img.alt) } satisfies ImageValue;
  }
  return str(v);
}

/** Optional sub-field strings are stored as undefined (omitted) rather than "". */
function subToStored(f: SubField, v: unknown): unknown {
  if (f.kind === "text" || f.kind === "textarea" || f.kind === "url") {
    const s = str(v).trim();
    return s === "" && !f.required ? undefined : s;
  }
  if (f.kind === "image") return (v as ImageValue).url ? v : undefined;
  return v;
}

export function rowToValues(sections: Section[], row: Row | null): FormValues {
  const values: FormValues = {};
  for (const f of allFields(sections)) {
    const v = row?.[f.name];
    switch (f.kind) {
      case "number":
        values[f.name] = typeof v === "number" ? v : f.nullable ? "" : (f.min ?? 0);
        break;
      case "boolean":
        values[f.name] = Boolean(v);
        break;
      case "select":
        values[f.name] = str(v) || f.options[0]?.value || "";
        break;
      case "color":
        values[f.name] = str(v) || "#FF5A3C";
        break;
      case "tags":
      case "lines":
      case "relation":
        values[f.name] = Array.isArray(v) ? v.map(String) : [];
        break;
      case "richtext":
        values[f.name] = (v as RichTextDoc | null) ?? null;
        break;
      case "image":
        values[f.name] = {
          url: str(row?.[f.columns.url]),
          publicId: (row?.[f.columns.publicId] as string | null) ?? null,
          alt: f.columns.alt ? str(row?.[f.columns.alt]) : "",
        } satisfies ImageValue;
        break;
      case "file":
        values[f.name] = {
          url: str(row?.[f.columns.url]),
          publicId: (row?.[f.columns.publicId] as string | null) ?? null,
          format: f.columns.format ? ((row?.[f.columns.format] as string | null) ?? null) : null,
        } satisfies FileValue;
        break;
      case "repeater":
        values[f.name] = Array.isArray(v)
          ? v.map((item: Row) => Object.fromEntries(f.fields.map((sf) => [sf.name, subFromStored(sf, item?.[sf.name])])))
          : [];
        break;
      case "group":
        values[f.name] = Object.fromEntries(f.fields.map((sf) => [sf.name, subFromStored(sf, (v as Row | null)?.[sf.name])]));
        break;
      default:
        values[f.name] = str(v);
    }
  }
  return values;
}

/**
 * Converts validated form values into DB column values. Relation fields are returned separately
 * because they live in join tables.
 */
export function valuesToRow(sections: Section[], values: FormValues): { row: Row; relations: Record<string, string[]> } {
  const row: Row = {};
  const relations: Record<string, string[]> = {};
  for (const f of allFields(sections)) {
    const v = values[f.name];
    switch (f.kind) {
      case "text":
      case "textarea":
      case "url":
        row[f.name] = f.nullable && str(v) === "" ? null : str(v);
        break;
      case "date":
        row[f.name] = str(v) === "" ? null : str(v);
        break;
      case "number":
        row[f.name] = v === "" ? null : v;
        break;
      case "image": {
        const img = v as ImageValue;
        row[f.columns.url] = img.url || null;
        row[f.columns.publicId] = img.url ? img.publicId : null;
        if (f.columns.alt) row[f.columns.alt] = img.url ? img.alt : null;
        break;
      }
      case "file": {
        const file = v as FileValue;
        row[f.columns.url] = file.url || null;
        row[f.columns.publicId] = file.url ? file.publicId : null;
        if (f.columns.format) row[f.columns.format] = file.url ? (file.format ?? guessFormat(file.url)) : null;
        break;
      }
      case "repeater":
        row[f.name] = (v as Row[]).map((item) =>
          Object.fromEntries(f.fields.map((sf) => [sf.name, subToStored(sf, item[sf.name])]).filter(([, x]) => x !== undefined)),
        );
        break;
      case "group": {
        const obj = Object.fromEntries(
          f.fields.map((sf) => [sf.name, subToStored(sf, (v as Row)[sf.name])]).filter(([, x]) => x !== undefined),
        );
        const meaningful = Object.values(obj).some((x) => (Array.isArray(x) ? x.length > 0 : x !== false && x !== 0 && x !== ""));
        row[f.name] = f.nullable && !meaningful ? null : obj;
        break;
      }
      case "relation":
        relations[f.name] = v as string[];
        break;
      default:
        row[f.name] = v;
    }
  }
  return { row, relations };
}

export function guessFormat(url: string): string | null {
  const m = /\.([a-z0-9]{2,5})(?:$|\?)/i.exec(url);
  return m?.[1]?.toLowerCase() ?? null;
}

/** First error message per top-level field, for mapping server errors back onto the form. */
export function flattenIssues(issues: z.core.$ZodIssue[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".");
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}
