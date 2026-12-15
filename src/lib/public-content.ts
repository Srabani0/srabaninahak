import type { RichTextDoc, RichTextNode } from "@/types/content";

/**
 * The last gate between the database and visitors. Two kinds of unfinished content live in the
 * admin on purpose and must never be shown publicly:
 *   - `[TODO: …]` markers: facts only the owner can fill in;
 *   - `/seed/…` artwork: the sketch placeholders the site was seeded with.
 * Admin screens and draft preview read the raw rows, so the markers stay visible there.
 * Client-safe: no server imports.
 */
export const TODO_RE = /\[TODO\b[^\]]*\]?/i;

export const hasTodo = (v: unknown): boolean => typeof v === "string" && TODO_RE.test(v);

export const isPlaceholderAsset = (url: string | null | undefined): boolean => Boolean(url && /^\/seed\//.test(url));

/** Drops paragraphs, list items and cells that still contain a TODO, then any container left empty. */
function cleanNode(node: RichTextNode): RichTextNode | null {
  if (node.type === "text") return hasTodo(node.text) ? null : node;
  if (node.type === "image" && isPlaceholderAsset(node.attrs?.src as string | undefined)) return null;
  if (!node.content) return node;
  const inline = node.content.some((c) => c.type === "text");
  if (inline && hasTodo(node.content.map((c) => c.text ?? "").join(""))) return null;
  const content = node.content.map(cleanNode).filter((c): c is RichTextNode => c !== null);
  return content.length ? { ...node, content } : null;
}

export function cleanRichText(doc: RichTextDoc): RichTextDoc | null {
  const content = (doc.content ?? []).map(cleanNode).filter((c): c is RichTextNode => c !== null);
  // A heading with nothing under it (its text was a TODO) is noise.
  const kept = content.filter((n, i) => n.type !== "heading" || (content[i + 1] !== undefined && content[i + 1]!.type !== "heading"));
  return kept.length ? { ...doc, content: kept } : null;
}

const isDoc = (v: unknown): v is RichTextDoc => typeof v === "object" && v !== null && (v as { type?: unknown }).type === "doc";

function clean(value: unknown, nullable: boolean): unknown {
  if (typeof value === "string") return hasTodo(value) || isPlaceholderAsset(value) ? (nullable ? null : "") : value;
  if (value === null || typeof value !== "object" || value instanceof Date) return value;
  if (isDoc(value)) return cleanRichText(value);
  if (Array.isArray(value)) {
    return value
      .filter((v) => !(typeof v === "string" && hasTodo(v)))
      // A repeater item with any unfinished part is hidden as a whole.
      .filter((v) => !(v && typeof v === "object" && Object.values(v).some(hasTodo)))
      .map((v) => clean(v, false));
  }
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clean(v, false)]));
}

/** Removes every TODO marker and placeholder asset from a database row. */
export function publicRow<T extends object>(row: T, nullableColumns: ReadonlySet<string> = NULLABLE): T {
  return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, clean(v, nullableColumns.has(k))])) as T;
}

/** Columns that are `string | null` in the schema; everything else becomes "" when hidden. */
const NULLABLE: ReadonlySet<string> = new Set([
  "role",
  "team",
  "duration",
  "clientContext",
  "liveUrl",
  "repoUrl",
  "demoUrl",
  "demoEmail",
  "demoPassword",
  "srsUrl",
  "seoDescription",
  "organizer",
  "location",
  "companyUrl",
  "coverImageUrl",
  "certificateUrl",
  "logoUrl",
  "photoUrl",
  "heroPhotoUrl",
  "resumeUrl",
  "avatarUrl",
  "linkedinUrl",
]);
