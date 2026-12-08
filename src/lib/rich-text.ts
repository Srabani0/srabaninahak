import type { RichTextDoc, RichTextNode } from "@/types/content";

/* Tiny builders for Tiptap JSON — used by the seed script and tests. */

const textNode = (text: string): RichTextNode => ({ type: "text", text });

export const p = (text: string): RichTextNode => ({ type: "paragraph", content: [textNode(text)] });

export const h = (level: 2 | 3, text: string): RichTextNode => ({
  type: "heading",
  attrs: { level },
  content: [textNode(text)],
});

export const ul = (items: string[]): RichTextNode => ({
  type: "bulletList",
  content: items.map((item) => ({ type: "listItem", content: [p(item)] })),
});

export const quote = (text: string): RichTextNode => ({ type: "blockquote", content: [p(text)] });

export const doc = (...content: RichTextNode[]): RichTextDoc => ({ type: "doc", content });

/** Flattens a Tiptap document to plain text (for excerpts, search, reading time). */
export function richTextToPlain(node: RichTextDoc | RichTextNode | null | undefined): string {
  if (!node) return "";
  if ("text" in node && typeof node.text === "string") return node.text;
  const children = node.content ?? [];
  const joiner = node.type === "doc" ? "\n\n" : node.type === "bulletList" ? "\n" : "";
  return children.map((child) => richTextToPlain(child)).join(joiner);
}

/** ~220 words per minute, minimum 1. */
export function readingMinutes(content: RichTextDoc | null | undefined): number {
  const words = richTextToPlain(content).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}
