"use client";

import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  SquareCode,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import type { RichTextDoc } from "@/types/content";

import { filesFromClipboard } from "../paste";
import { uploadFile, validateFile } from "../upload";
import { Dropzone, ProgressBar } from "./dropzone";

interface RichTextEditorProps {
  id: string;
  value: RichTextDoc | null;
  onChange: (value: RichTextDoc | null) => void;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  /** Upload folder for inline images. */
  folder?: string;
}

/**
 * Tiptap editor that stores ProseMirror JSON — rendered on the public site by the server-side
 * <RichText> renderer, so the editor bundle never ships to visitors.
 */
export function RichTextEditor({ id, value, onChange, placeholder, invalid, describedBy, folder = "library" }: RichTextEditorProps) {
  const [dialog, setDialog] = useState<"link" | "image" | null>(null);
  /** An image pasted or dropped into the text — handed to the image dialog to upload. */
  const [incoming, setIncoming] = useState<File | null>(null);
  const takeImage = (files: File[]) => {
    const image = files.find((f) => f.type.startsWith("image/"));
    if (!image) return false;
    setIncoming(image);
    setDialog("image");
    return true;
  };

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: "noopener noreferrer" } },
      }),
      Highlight,
      Image.configure({ HTMLAttributes: { class: "rounded-xl border border-line" } }),
      Placeholder.configure({ placeholder: placeholder ?? "Write something…" }),
      CharacterCount,
    ],
    content: value ?? undefined,
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
        ...(invalid ? { "aria-invalid": "true" } : {}),
        class: "prose-sketch min-h-[180px] max-w-none px-5 py-4 outline-none",
      },
      // Screenshots / copied images: upload to Cloudinary (via the dialog, which asks for alt text)
      // instead of the browser's default of dropping them or inlining a huge data: URL.
      handlePaste: (_view, event) => {
        // Copied text that happens to carry an image too (Word, Excel) stays a text paste.
        if (event.clipboardData?.getData("text/plain").trim()) return false;
        const files = filesFromClipboard(event.clipboardData);
        if (!files.length || !takeImage(files)) return false;
        event.preventDefault();
        return true;
      },
      handleDrop: (_view, event) => {
        const files = event.dataTransfer?.files ? [...event.dataTransfer.files] : [];
        if (!files.length || !takeImage(files)) return false;
        event.preventDefault();
        return true;
      },
    },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? null : (e.getJSON() as RichTextDoc)),
  });

  return (
    <div
      className={cn(
        "rounded-2xl border-2 bg-surface transition-[border-color,box-shadow] focus-within:border-fg focus-within:shadow-[3px_3px_0_0_var(--accent)]",
        invalid ? "border-[#d93a1f]" : "border-line hover:border-fg/40",
      )}
    >
      {editor ? <Toolbar editor={editor} onLink={() => setDialog("link")} onImage={() => setDialog("image")} /> : <div className="h-12 border-b border-line" />}
      <EditorContent editor={editor} />
      {editor && <WordCount editor={editor} />}
      {editor && <LinkDialog editor={editor} open={dialog === "link"} onClose={() => setDialog(null)} />}
      {editor && <ImageDialog
          editor={editor}
          folder={folder}
          open={dialog === "image"}
          incoming={incoming}
          onIncomingTaken={() => setIncoming(null)}
          onClose={() => {
            setIncoming(null);
            setDialog(null);
          }}
        />}
    </div>
  );
}

function WordCount({ editor }: { editor: Editor }) {
  const words = useEditorState({ editor, selector: ({ editor: e }) => e.storage.characterCount.words() as number });
  return (
    <div className="flex justify-end border-t border-line px-4 py-1.5 font-mono text-[11px] text-muted" aria-live="off">
      {words} words · ~{Math.max(1, Math.round(words / 220))} min read
    </div>
  );
}

function Toolbar({ editor, onLink, onImage }: { editor: Editor; onLink: () => void; onImage: () => void }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      highlight: e.isActive("highlight"),
      code: e.isActive("code"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      codeBlock: e.isActive("codeBlock"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();

  const groups: { label: string; icon: React.ComponentType<{ className?: string }>; active?: boolean; disabled?: boolean; run: () => void }[][] = [
    [
      { label: "Bold", icon: Bold, active: state.bold, run: () => chain().toggleBold().run() },
      { label: "Italic", icon: Italic, active: state.italic, run: () => chain().toggleItalic().run() },
      { label: "Underline", icon: UnderlineIcon, active: state.underline, run: () => chain().toggleUnderline().run() },
      { label: "Strikethrough", icon: Strikethrough, active: state.strike, run: () => chain().toggleStrike().run() },
      { label: "Highlight (marker)", icon: Highlighter, active: state.highlight, run: () => chain().toggleHighlight().run() },
      { label: "Inline code", icon: Code, active: state.code, run: () => chain().toggleCode().run() },
    ],
    [
      { label: "Heading", icon: Heading2, active: state.h2, run: () => chain().toggleHeading({ level: 2 }).run() },
      { label: "Subheading", icon: Heading3, active: state.h3, run: () => chain().toggleHeading({ level: 3 }).run() },
      { label: "Bullet list", icon: List, active: state.bullet, run: () => chain().toggleBulletList().run() },
      { label: "Numbered list", icon: ListOrdered, active: state.ordered, run: () => chain().toggleOrderedList().run() },
      { label: "Quote", icon: Quote, active: state.quote, run: () => chain().toggleBlockquote().run() },
      { label: "Code block", icon: SquareCode, active: state.codeBlock, run: () => chain().toggleCodeBlock().run() },
      { label: "Divider", icon: Minus, run: () => chain().setHorizontalRule().run() },
    ],
    [
      { label: "Link", icon: Link2, active: state.link, run: onLink },
      { label: "Image", icon: ImagePlus, run: onImage },
    ],
    [
      { label: "Undo", icon: Undo2, disabled: !state.canUndo, run: () => chain().undo().run() },
      { label: "Redo", icon: Redo2, disabled: !state.canRedo, run: () => chain().redo().run() },
    ],
  ];

  return (
    <div role="toolbar" aria-label="Formatting" className="sticky top-0 z-10 flex flex-wrap items-center gap-1 rounded-t-2xl border-b border-line bg-surface/95 px-2 py-1.5 backdrop-blur">
      {groups.map((group, gi) => (
        <div key={gi} className={cn("flex items-center gap-0.5", gi > 0 && "border-l border-line pl-1")}>
          {group.map(({ label, icon: Icon, active, disabled, run }) => (
            <button
              key={label}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={active ?? undefined}
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={run}
              className={cn(
                "grid size-9 place-items-center rounded-lg transition-colors disabled:opacity-35",
                active ? "bg-fg text-bg" : "text-fg hover:bg-fg/[0.07]",
              )}
            >
              <Icon className="size-4" aria-hidden />
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

function DialogCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="w-full max-w-lg rounded-3xl border-2 border-fg bg-surface p-7 shadow-[6px_6px_0_0_var(--fg)]">
      <h2 className="mb-5 text-xl font-bold">{title}</h2>
      {children}
    </div>
  );
}

function LinkDialog({ editor, open, onClose }: { editor: Editor; open: boolean; onClose: () => void }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Start from the current link when the cursor is on one.
  useEffect(() => {
    if (!open) return;
    setUrl((editor.getAttributes("link").href as string | undefined) ?? "");
    setError(null);
  }, [open, editor]);

  const apply = () => {
    const v = url.trim();
    if (!v) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      onClose();
      return;
    }
    if (!/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(v)) {
      setError("Start with https://, mailto:, tel:, / or #");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: v }).run();
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} label="Link" tone="paper" className="items-center justify-center p-4">
      <DialogCard title="Link">
        <form
          onSubmit={(e) => {
            // Portalled, but React still bubbles submit to the surrounding content form.
            e.preventDefault();
            e.stopPropagation();
            apply();
          }}
        >
          <Label htmlFor="rte-link">URL</Label>
          <Input id="rte-link" data-autofocus value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com" aria-invalid={error ? true : undefined} />
          {error && <p className="mt-1.5 text-sm text-[#b3301a]">{error}</p>}
          <p className="mt-2 text-xs text-muted">Leave empty and apply to remove the link.</p>
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Apply</Button>
          </div>
        </form>
      </DialogCard>
    </Modal>
  );
}

function ImageDialog({
  editor,
  folder,
  open,
  incoming,
  onIncomingTaken,
  onClose,
}: {
  editor: Editor;
  folder: string;
  open: boolean;
  incoming: File | null;
  onIncomingTaken: () => void;
  onClose: () => void;
}) {
  const [src, setSrc] = useState("");
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setSrc("");
    setAlt("");
    setCaption("");
    setError(null);
    setProgress(null);
  };
  const close = () => {
    reset();
    onClose();
  };

  const upload = async (file: File) => {
    const problem = validateFile(file, "image");
    if (problem) return void toast.error(problem);
    setProgress(0);
    try {
      const media = await uploadFile(file, folder, { onProgress: setProgress });
      setSrc(media.url);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setProgress(null);
    }
  };

  // A file pasted/dropped into the editor starts uploading as soon as the dialog opens.
  useEffect(() => {
    if (!open || !incoming) return;
    onIncomingTaken();
    void upload(incoming);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per handed-over file
  }, [open, incoming]);

  const insert = () => {
    if (!src.trim()) return setError("Upload an image or paste its URL");
    if (!/^(https:\/\/|\/)/.test(src.trim())) return setError("Image URL must start with https:// or /");
    if (!alt.trim()) return setError("Alt text is required");
    editor.chain().focus().setImage({ src: src.trim(), alt: alt.trim(), title: caption.trim() || undefined }).run();
    close();
  };

  return (
    <Modal open={open} onClose={close} label="Insert image" tone="paper" className="items-center justify-center p-4">
      <DialogCard title="Insert image">
        <div className="space-y-4">
          {progress !== null ? (
            <ProgressBar value={progress} label="Uploading" />
          ) : src ? (
            // eslint-disable-next-line @next/next/no-img-element -- preview of an arbitrary URL
            <img src={src} alt="" className="max-h-48 w-full rounded-xl border border-line object-contain" />
          ) : (
            <Dropzone accept="image/*" onFiles={(f) => f[0] && upload(f[0])} hint="Up to 10 MB" compact />
          )}
          <div>
            <Label htmlFor="rte-img-src">…or image URL</Label>
            <Input id="rte-img-src" value={src} onChange={(e) => setSrc(e.target.value)} placeholder="https://res.cloudinary.com/…" className="h-10" />
          </div>
          <div>
            <Label htmlFor="rte-img-alt">
              Alt text <span className="text-[#b3301a]">*</span>
            </Label>
            <Input id="rte-img-alt" data-autofocus value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Describe the image" className="h-10" />
          </div>
          <div>
            <Label htmlFor="rte-img-caption">Caption (optional)</Label>
            <Input id="rte-img-caption" value={caption} onChange={(e) => setCaption(e.target.value)} className="h-10" />
          </div>
          {error && <p className="text-sm text-[#b3301a]">{error}</p>}
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button onClick={insert} disabled={progress !== null}>
            Insert
          </Button>
        </div>
      </DialogCard>
    </Modal>
  );
}
