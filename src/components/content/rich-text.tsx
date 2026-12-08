import type { ReactNode } from "react";

import { SmartImage } from "@/components/ui/smart-image";
import { cn } from "@/lib/utils";
import type { RichTextDoc, RichTextMark, RichTextNode } from "@/types/content";

/**
 * Renders Tiptap/ProseMirror JSON to React on the server — no editor bundle on public pages.
 * Unknown node types render their children; links are restricted to safe protocols.
 */
export function RichText({ content, className }: { content: RichTextDoc | null | undefined; className?: string }) {
  if (!content?.content?.length) return null;
  return <div className={cn("prose-sketch", className)}>{content.content.map((n, i) => renderNode(n, i))}</div>;
}

function safeHref(href: unknown): string | null {
  if (typeof href !== "string") return null;
  if (href.startsWith("/") || href.startsWith("#")) return href;
  try {
    const url = new URL(href);
    return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol) ? href : null;
  } catch {
    return null;
  }
}

function applyMarks(text: ReactNode, marks: RichTextMark[] | undefined, key: number): ReactNode {
  return (marks ?? []).reduce<ReactNode>((acc, mark, i) => {
    const k = `${key}-${i}`;
    switch (mark.type) {
      case "bold":
        return <strong key={k}>{acc}</strong>;
      case "italic":
        return <em key={k}>{acc}</em>;
      case "underline":
        return <u key={k}>{acc}</u>;
      case "strike":
        return <s key={k}>{acc}</s>;
      case "code":
        return <code key={k}>{acc}</code>;
      case "highlight":
        return <mark key={k} className="marker bg-transparent text-inherit">{acc}</mark>;
      case "link": {
        const href = safeHref(mark.attrs?.href);
        if (!href) return acc;
        const external = /^https?:/.test(href);
        return (
          <a key={k} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {acc}
          </a>
        );
      }
      default:
        return acc;
    }
  }, text);
}

function children(node: RichTextNode): ReactNode {
  return node.content?.map((c, i) => renderNode(c, i));
}

function renderNode(node: RichTextNode, key: number): ReactNode {
  switch (node.type) {
    case "text":
      return applyMarks(node.text ?? "", node.marks, key);
    case "paragraph":
      return <p key={key}>{children(node)}</p>;
    case "heading": {
      const level = Number(node.attrs?.level ?? 2);
      if (level <= 2) return <h2 key={key}>{children(node)}</h2>;
      if (level === 3) return <h3 key={key}>{children(node)}</h3>;
      return <h4 key={key}>{children(node)}</h4>;
    }
    case "bulletList":
      return <ul key={key}>{children(node)}</ul>;
    case "orderedList":
      return <ol key={key} start={typeof node.attrs?.start === "number" ? node.attrs.start : undefined}>{children(node)}</ol>;
    case "listItem":
      return <li key={key}>{children(node)}</li>;
    case "blockquote":
      return <blockquote key={key}>{children(node)}</blockquote>;
    case "codeBlock":
      return (
        <pre key={key}>
          <code>{node.content?.map((c) => c.text ?? "").join("")}</code>
        </pre>
      );
    case "horizontalRule":
      return <hr key={key} />;
    case "hardBreak":
      return <br key={key} />;
    case "image": {
      const src = typeof node.attrs?.src === "string" ? node.attrs.src : null;
      if (!src) return null;
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
      return (
        <figure key={key}>
          <SmartImage src={src} alt={alt} width={1600} height={1000} sizes="(min-width: 768px) 720px, 100vw" className="h-auto w-full rounded-2xl border border-line" />
          {typeof node.attrs?.title === "string" && <figcaption>{node.attrs.title}</figcaption>}
        </figure>
      );
    }
    default:
      return node.content ? <div key={key}>{children(node)}</div> : null;
  }
}
