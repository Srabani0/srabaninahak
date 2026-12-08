"use client";

import { AlertTriangle, Check, Copy, FileText, Pencil, Search, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SmartImage } from "@/components/ui/smart-image";
import type { Media } from "@/db/schema";
import { deleteLibraryMediaAction, updateMediaAction } from "@/lib/admin/media-actions";
import { isPdfUrl, pdfPreviewUrl } from "@/lib/cloudinary/loader";
import { cn, formatDate } from "@/lib/utils";

import { useConfirm } from "./confirm";
import { Dropzone, ProgressBar } from "./fields/dropzone";
import { formatBytes, uploadFile, validateFile } from "./upload";

type Kind = "all" | "images" | "files";
interface Upload {
  key: string;
  name: string;
  progress: number;
}

const isImage = (m: Media) => m.resourceType === "image" && m.format?.toLowerCase() !== "pdf" && !isPdfUrl(m.url);

export function MediaLibrary({ initial, uploadsEnabled }: { initial: Media[]; uploadsEnabled: boolean }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [items, setItems] = useState(initial);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [kind, setKind] = useState<Kind>("all");
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((m) => {
      if (kind === "images" && !isImage(m)) return false;
      if (kind === "files" && isImage(m)) return false;
      return !q || `${m.altText} ${m.caption ?? ""} ${m.format ?? ""}`.toLowerCase().includes(q);
    });
  }, [items, kind, query]);

  const onFiles = (files: File[]) => {
    const queue: { file: File; key: string }[] = [];
    for (const file of files) {
      const problem = validateFile(file, file.type.startsWith("image/") ? "image" : "file");
      if (problem) toast.error(problem);
      else queue.push({ file, key: crypto.randomUUID() });
    }
    if (!queue.length) return;
    setUploads((u) => [...u, ...queue.map((q) => ({ key: q.key, name: q.file.name, progress: 0 }))]);
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const { file, key } = next;
        try {
          const media = await uploadFile(file, "library", { onProgress: (p) => setUploads((u) => u.map((x) => (x.key === key ? { ...x, progress: p } : x))) });
          setItems((list) => [media, ...list]);
        } catch (e) {
          toast.error(`${file.name}: ${e instanceof Error ? e.message : "upload failed"}`);
        } finally {
          setUploads((u) => u.filter((x) => x.key !== key));
        }
      }
    };
    void Promise.all([worker(), worker(), worker()]).then(() => {
      toast.success("Uploads finished — add alt text to each image");
      router.refresh();
    });
  };

  const remove = async (m: Media) => {
    const ok = await confirm({
      title: "Delete this file permanently?",
      body: "It's removed from Cloudinary too. Files still used by a page can't be deleted — you'll be told where they're used.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    const res = await deleteLibraryMediaAction(m.id);
    if (!res.ok) return void toast.error(res.error, { duration: 8000 });
    setItems((list) => list.filter((x) => x.id !== m.id));
    toast.success(res.message ?? "Deleted");
  };

  return (
    <div className="max-w-6xl">
      <p className="font-hand text-2xl text-accent-ink">the drawer of everything</p>
      <h1 className="text-3xl font-bold sm:text-4xl">Media library</h1>
      <p className="mt-1 text-sm text-muted">Every upload lands here. Pick from it anywhere you set an image or file.</p>

      {!uploadsEnabled && (
        <div role="note" className="mt-6 flex gap-3 rounded-2xl border-2 border-fg bg-[#fff4d6] p-4 text-sm text-[#5c4300] dark:bg-[#3a2f10] dark:text-[#ffe6a3]">
          <AlertTriangle className="size-5 shrink-0" aria-hidden />
          <p>
            Uploads are off until <code className="font-mono">CLOUDINARY_CLOUD_NAME</code>, <code className="font-mono">CLOUDINARY_API_KEY</code> and{" "}
            <code className="font-mono">CLOUDINARY_API_SECRET</code> are set. You can still paste image URLs into any field.
          </p>
        </div>
      )}

      <Dropzone accept="image/*,application/pdf" multiple onFiles={onFiles} disabled={!uploadsEnabled} className="mt-6" hint="Images up to 10 MB · PDFs up to 20 MB · several at once" />
      {uploads.length > 0 && (
        <div className="mt-4 space-y-3 rounded-2xl border-2 border-line p-4" aria-live="polite">
          {uploads.map((u) => (
            <ProgressBar key={u.key} value={u.progress} label={u.name} />
          ))}
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search alt text, caption or format…" aria-label="Search library" className="h-11 pl-11" />
        </div>
        <div role="tablist" aria-label="File type" className="flex gap-1 rounded-xl border-2 border-line p-1">
          {(["all", "images", "files"] as Kind[]).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => setKind(k)} className={cn("rounded-lg px-3 py-1.5 text-sm font-medium capitalize", kind === k ? "bg-fg text-bg" : "text-muted hover:text-fg")}>
              {k}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="mt-12 text-center text-muted">{items.length ? "Nothing matches." : "No uploads yet."}</p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
          {visible.map((m) => (
            <LibraryCard key={m.id} media={m} onDelete={() => remove(m)} onSaved={(patch) => setItems((list) => list.map((x) => (x.id === m.id ? { ...x, ...patch } : x)))} />
          ))}
        </ul>
      )}
    </div>
  );
}

function LibraryCard({ media, onDelete, onSaved }: { media: Media; onDelete: () => void; onSaved: (patch: Partial<Media>) => void }) {
  const [editing, setEditing] = useState(false);
  const [alt, setAlt] = useState(media.altText);
  const [caption, setCaption] = useState(media.caption ?? "");
  const [copied, setCopied] = useState(false);
  const [saving, startSaving] = useTransition();
  const image = isImage(media);
  const pdf = !image && isPdfUrl(media.url, media.format);

  const save = () =>
    startSaving(async () => {
      const r = await updateMediaAction({ id: media.id, altText: alt, caption });
      if (!r.ok) return void toast.error(r.error);
      onSaved({ altText: alt.trim(), caption: caption.trim() || null });
      setEditing(false);
      toast.success("Saved");
    });

  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border-2 border-line bg-surface">
      <a href={media.url} target="_blank" rel="noopener noreferrer" className="relative block aspect-[4/3] bg-fg/[0.04]" aria-label={`Open ${media.altText}`}>
        {image ? (
          <SmartImage src={media.url} alt="" fill sizes="(min-width: 1280px) 260px, 45vw" className="object-cover" />
        ) : pdf ? (
          <SmartImage src={pdfPreviewUrl(media.url, 400)} alt="" fill sizes="260px" className="object-cover object-top" />
        ) : (
          <FileText className="absolute inset-0 m-auto size-10 text-muted" aria-hidden />
        )}
        <span className="absolute left-2 top-2 rounded-full bg-fg px-2 py-0.5 font-mono text-[10px] uppercase text-bg">{media.format ?? media.resourceType}</span>
      </a>
      {editing ? (
        <div className="space-y-2 p-3">
          <Label htmlFor={`lib-alt-${media.id}`} className="text-xs">
            {image ? "Alt text" : "Title"}
          </Label>
          <Input id={`lib-alt-${media.id}`} value={alt} onChange={(e) => setAlt(e.target.value)} className="h-9 text-sm" />
          <Label htmlFor={`lib-cap-${media.id}`} className="text-xs">
            Caption
          </Label>
          <Input id={`lib-cap-${media.id}`} value={caption} onChange={(e) => setCaption(e.target.value)} className="h-9 text-sm" />
          <div className="flex justify-end gap-1 pt-1">
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="ink" onClick={save} loading={saving} disabled={!alt.trim()}>
              Save
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col p-3">
          <p className="line-clamp-2 text-sm" title={media.altText}>
            {media.altText}
          </p>
          <p className="mt-1 font-mono text-[10px] text-muted">
            {[media.width && media.height ? `${media.width}×${media.height}` : null, formatBytes(media.bytes), formatDate(media.createdAt)].filter(Boolean).join(" · ")}
          </p>
          <div className="mt-auto flex justify-end gap-0.5 pt-2">
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(media.url);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              aria-label="Copy URL"
              title="Copy URL"
              className="grid size-8 place-items-center rounded-lg text-muted hover:bg-fg/[0.06] hover:text-fg"
            >
              {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            </button>
            <button type="button" onClick={() => setEditing(true)} aria-label={`Edit details of ${media.altText}`} title="Edit" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-fg/[0.06] hover:text-fg">
              <Pencil className="size-4" aria-hidden />
            </button>
            <button type="button" onClick={onDelete} aria-label={`Delete ${media.altText}`} title="Delete" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-[#d93a1f]/10 hover:text-[#b3301a]">
              <Trash2 className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
