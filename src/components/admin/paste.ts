"use client";

import { useEffect, useRef, type RefObject } from "react";
import { toast } from "sonner";

/**
 * Clipboard uploads for the admin. Every upload area registers itself as a "paste target"; a single
 * document-level listener routes Ctrl/⌘+V to the right one:
 *   1. the target containing the focused element (e.g. you clicked the dropzone or an alt-text box),
 *   2. else, when a dialog is open, only targets inside that dialog,
 *   3. the target under the mouse pointer,
 *   4. the target you last clicked or focused,
 *   5. the only target on the page.
 * Pastes the browser already handled (text into inputs, images into the rich-text editor) are left alone.
 */

interface PasteTarget {
  ref: RefObject<HTMLElement | null>;
  accept: string;
  multiple: boolean;
  enabled: boolean;
  onFiles: (files: File[]) => void;
  lastActive: number;
}

const targets = new Set<{ current: PasteTarget }>();
let listening = false;

/** Does a file match an <input accept> list like "image/*,application/pdf,.pdf"? */
export function matchesAccept(file: File, accept: string): boolean {
  const rules = accept.split(",").map((r) => r.trim().toLowerCase()).filter(Boolean);
  if (!rules.length) return true;
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith(".")) return name.endsWith(rule);
    if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

const EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/avif": "avif",
  "application/pdf": "pdf",
};

/** Clipboard images are usually all called "image.png" — give them a unique, recognisable name. */
function renamePasted(file: File, index: number): File {
  const generic = !file.name || /^image\.(png|jpe?g|gif|webp)$/i.test(file.name) || /^blob$/i.test(file.name);
  if (!generic) return file;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
  const ext = EXT[file.type] ?? file.type.split("/")[1] ?? "png";
  return new File([file], `pasted-${stamp}${index ? `-${index + 1}` : ""}.${ext}`, { type: file.type, lastModified: Date.now() });
}

/** Files from a paste event (screenshots, images copied in a browser or file manager). */
export function filesFromClipboard(data: DataTransfer | null): File[] {
  if (!data) return [];
  const fromItems = [...data.items].filter((i) => i.kind === "file").map((i) => i.getAsFile()).filter((f): f is File => Boolean(f));
  const files = fromItems.length ? fromItems : [...data.files];
  return files.map(renamePasted);
}

/** True for files that came from the clipboard (their alt text can't be guessed from the name). */
export function isPastedFile(name: string): boolean {
  return /^pasted-\d{8}-\d{6}/.test(name);
}

/** Reads images/PDFs via the async Clipboard API (for the "Paste" buttons). */
export async function readClipboardFiles(accept: string): Promise<File[]> {
  if (!navigator.clipboard?.read) throw new Error("This browser can't read the clipboard from a button — press Ctrl+V (⌘V on Mac) instead.");
  let items: ClipboardItems;
  try {
    items = await navigator.clipboard.read();
  } catch {
    throw new Error("Clipboard access was blocked — allow it in the browser, or press Ctrl+V (⌘V on Mac) instead.");
  }
  const files: File[] = [];
  for (const item of items) {
    const type = item.types.find((t) => t.startsWith("image/") || t === "application/pdf");
    if (!type) continue;
    const blob = await item.getType(type);
    files.push(renamePasted(new File([blob], "image.png", { type }), files.length));
  }
  return files.filter((f) => matchesAccept(f, accept));
}

const isEditable = (el: Element | null) =>
  !!el && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || (el as HTMLElement).isContentEditable);

const visible = (el: HTMLElement) => el.isConnected && el.getClientRects().length > 0;

function pick(event: ClipboardEvent): PasteTarget | null {
  let live = [...targets].map((t) => t.current).filter((t) => t.enabled && t.ref.current && visible(t.ref.current));
  if (!live.length) return null;

  const origin = (event.target instanceof Element ? event.target : null) ?? document.activeElement;
  const containing = live.filter((t) => origin && t.ref.current!.contains(origin));
  // Innermost wins when targets are nested.
  if (containing.length) return containing.sort((a, b) => (a.ref.current!.contains(b.ref.current!) ? 1 : -1))[0]!;

  const dialogs = [...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]')];
  const dialog = dialogs.at(-1);
  if (dialog) live = live.filter((t) => dialog.contains(t.ref.current!));
  if (!live.length) return null;

  const hovered = live.filter((t) => t.ref.current!.matches(":hover"));
  if (hovered.length) return hovered.sort((a, b) => (a.ref.current!.contains(b.ref.current!) ? 1 : -1))[0]!;

  const recent = live.filter((t) => t.lastActive > 0).sort((a, b) => b.lastActive - a.lastActive)[0];
  if (recent) return recent;
  return live.length === 1 ? live[0]! : null;
}

function onPaste(event: ClipboardEvent) {
  if (event.defaultPrevented) return;
  const files = filesFromClipboard(event.clipboardData);
  if (!files.length) return;
  // Typing in a text box and the clipboard also holds text (e.g. copied from Word/Excel) → a normal text paste.
  if (isEditable(document.activeElement) && event.clipboardData?.types.includes("text/plain")) return;

  const target = pick(event);
  if (!target) {
    if (isEditable(document.activeElement)) return;
    event.preventDefault();
    toast.info("Click the upload area you want first, then paste again.");
    return;
  }
  event.preventDefault();
  const accepted = files.filter((f) => matchesAccept(f, target.accept));
  if (!accepted.length) {
    toast.error("That clipboard item isn't a supported file type here.");
    return;
  }
  target.onFiles(target.multiple ? accepted : accepted.slice(0, 1));
}

/**
 * Registers an element as a paste target. Returns a ref to attach to the element that should
 * count as "the upload area" (focus, hover and clicks inside it make it the target).
 */
export function usePasteTarget<T extends HTMLElement = HTMLDivElement>(options: {
  accept: string;
  multiple?: boolean;
  enabled?: boolean;
  onFiles: (files: File[]) => void;
}) {
  const ref = useRef<T | null>(null);
  const entry = useRef<PasteTarget>({ ref, accept: options.accept, multiple: false, enabled: true, onFiles: options.onFiles, lastActive: 0 });
  // Keep the latest callback/options without re-registering.
  entry.current.accept = options.accept;
  entry.current.multiple = Boolean(options.multiple);
  entry.current.enabled = options.enabled ?? true;
  entry.current.onFiles = options.onFiles;

  useEffect(() => {
    const box = entry;
    targets.add(box);
    if (!listening) {
      document.addEventListener("paste", onPaste);
      listening = true;
    }
    const el = ref.current;
    const touch = () => {
      box.current.lastActive = performance.now();
    };
    el?.addEventListener("pointerdown", touch);
    el?.addEventListener("focusin", touch);
    return () => {
      el?.removeEventListener("pointerdown", touch);
      el?.removeEventListener("focusin", touch);
      targets.delete(box);
      if (!targets.size) {
        document.removeEventListener("paste", onPaste);
        listening = false;
      }
    };
  }, []);

  return ref;
}

/** onClick handler for "Paste" buttons. */
export async function pasteFromButton(accept: string, multiple: boolean, onFiles: (files: File[]) => void) {
  try {
    const files = await readClipboardFiles(accept);
    if (!files.length) {
      toast.info("No image found on the clipboard — copy an image or take a screenshot first.");
      return;
    }
    onFiles(multiple ? files : files.slice(0, 1));
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Couldn't read the clipboard");
  }
}

/** Same on server and client (no platform sniffing → no hydration mismatch). */
export const PASTE_HINT = "Ctrl+V / ⌘V";
