"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AlertCircle, Check, GripVertical, Library, Pencil, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SmartImage } from "@/components/ui/smart-image";
import type { Media, MediaEntity } from "@/db/schema";
import { attachMediaAction, detachMediaAction, reorderMediaAction, updateMediaAction } from "@/lib/admin/media-actions";
import { cn } from "@/lib/utils";

import { useConfirm } from "./confirm";
import { Dropzone, ProgressBar } from "./fields/dropzone";
import { LibraryPicker } from "./fields/library-picker";
import { uploadFile, validateFile } from "./upload";

interface Pending {
  key: string;
  name: string;
  progress: number;
  /** Library row once uploaded. */
  media?: Media;
  alt: string;
  caption: string;
  error?: string;
}

interface MediaManagerProps {
  entityType: MediaEntity;
  entityId: string;
  title: string;
  folder: string;
  initial: Media[];
}

/**
 * Photo gallery for one entity: multi-file drag-and-drop upload with per-file progress,
 * a review step where alt text is required before photos are attached, drag-to-reorder
 * (pointer or keyboard), inline alt/caption editing and removal.
 */
export function MediaManager({ entityType, entityId, title, folder, initial }: MediaManagerProps) {
  const router = useRouter();
  const confirm = useConfirm();
  const [items, setItems] = useState<Media[]>(initial);
  const [pending, setPending] = useState<Pending[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, startSaving] = useTransition();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const patchPending = (key: string, patch: Partial<Pending>) => setPending((list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  const onFiles = (files: File[]) => {
    const accepted: { file: File; entry: Pending }[] = [];
    for (const file of files) {
      const problem = validateFile(file, "image");
      if (problem) {
        toast.error(problem);
        continue;
      }
      accepted.push({ file, entry: { key: crypto.randomUUID(), name: file.name, progress: 0, alt: "", caption: "" } });
    }
    if (!accepted.length) return;
    setPending((list) => [...list, ...accepted.map((a) => a.entry)]);
    // Upload up to three at a time.
    const queue = [...accepted];
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const { file, entry } = next;
        try {
          const media = await uploadFile(file, folder, { onProgress: (p) => patchPending(entry.key, { progress: p }) });
          patchPending(entry.key, { media, progress: 1 });
        } catch (e) {
          patchPending(entry.key, { error: e instanceof Error ? e.message : "Upload failed" });
        }
      }
    };
    void Promise.all([worker(), worker(), worker()]);
  };

  const ready = pending.filter((p) => p.media);
  const canAttach = ready.length > 0 && ready.every((p) => p.alt.trim()) && pending.every((p) => p.media || p.error);

  const attach = (entries: { media: Media; alt: string; caption: string }[]) =>
    startSaving(async () => {
      const result = await attachMediaAction({
        entityType,
        entityId,
        items: entries.map(({ media, alt, caption }) => ({
          url: media.url,
          publicId: media.publicId,
          altText: alt.trim(),
          caption: caption.trim() || null,
          width: media.width,
          height: media.height,
          format: media.format,
          bytes: media.bytes,
          resourceType: media.resourceType,
        })),
      });
      if (!result.ok) return void toast.error(result.error);
      setItems((list) => [...list, ...result.data]);
      toast.success(result.message ?? "Added");
      router.refresh();
    });

  const attachPending = () => {
    attach(ready.map((p) => ({ media: p.media!, alt: p.alt, caption: p.caption })));
    setPending((list) => list.filter((p) => !p.media));
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((m) => m.id === active.id);
    const to = items.findIndex((m) => m.id === over.id);
    const next = arrayMove(items, from, to);
    const previous = items;
    setItems(next);
    void reorderMediaAction(next.map((m) => m.id)).then((r) => {
      if (!r.ok) {
        setItems(previous);
        toast.error(r.error);
      }
    });
  };

  const remove = async (m: Media) => {
    const ok = await confirm({ title: "Remove this photo?", body: "It's removed from this gallery only — the file stays in your media library.", confirmLabel: "Remove", danger: true });
    if (!ok) return;
    const previous = items;
    setItems((list) => list.filter((x) => x.id !== m.id));
    const r = await detachMediaAction(m.id);
    if (!r.ok) {
      setItems(previous);
      toast.error(r.error);
    } else toast.success(r.message ?? "Removed");
  };

  return (
    <div className="rounded-3xl border-2 border-fg bg-surface p-6 shadow-[5px_5px_0_0_var(--fg)] sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{title}</h2>
          <p className="mt-1 text-sm text-muted">
            {items.length} photo{items.length === 1 ? "" : "s"} · drag to reorder (or focus the handle and use Space + arrow keys)
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setPickerOpen(true)}>
          <Library aria-hidden />
          Add from library
        </Button>
      </div>

      <Dropzone accept="image/*" multiple onFiles={onFiles} className="mt-6" hint="Select several at once · up to 10 MB each" />

      {pending.length > 0 && (
        <div className="mt-6 rounded-2xl border-2 border-accent bg-accent/5 p-5">
          <h3 className="font-semibold">Describe your photos</h3>
          <p className="mt-1 text-sm text-muted">Alt text is required — it&apos;s what screen-reader users hear instead of the image.</p>
          <ul className="mt-4 space-y-4">
            {pending.map((p) => (
              <li key={p.key} className="grid gap-4 sm:grid-cols-[120px_1fr_auto]">
                <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-line bg-fg/[0.04]">
                  {p.media ? (
                    <SmartImage src={p.media.url} alt="" fill sizes="120px" className="object-cover" />
                  ) : p.error ? (
                    <AlertCircle className="absolute inset-0 m-auto size-6 text-[#b3301a]" aria-hidden />
                  ) : null}
                </div>
                <div className="min-w-0 space-y-2">
                  {!p.media && !p.error && <ProgressBar value={p.progress} label={p.name} />}
                  {p.error && (
                    <p className="text-sm text-[#b3301a]">
                      {p.name}: {p.error}
                    </p>
                  )}
                  {p.media && (
                    <>
                      <Input
                        aria-label={`Alt text for ${p.name}`}
                        value={p.alt}
                        onChange={(e) => patchPending(p.key, { alt: e.target.value })}
                        placeholder={`Alt text for ${p.name} (required)`}
                        aria-invalid={!p.alt.trim() ? true : undefined}
                        className="h-10"
                      />
                      <Input aria-label={`Caption for ${p.name}`} value={p.caption} onChange={(e) => patchPending(p.key, { caption: e.target.value })} placeholder="Caption (optional)" className="h-10" />
                    </>
                  )}
                </div>
                <Button variant="ghost" size="icon" onClick={() => setPending((list) => list.filter((x) => x.key !== p.key))} aria-label={`Discard ${p.name}`}>
                  <X aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center justify-end gap-3">
            {!canAttach && ready.length > 0 && <span className="text-xs text-muted">Add alt text to every photo to continue</span>}
            <Button onClick={attachPending} disabled={!canAttach} loading={saving}>
              Add {ready.length || ""} photo{ready.length === 1 ? "" : "s"}
            </Button>
          </div>
        </div>
      )}

      {items.length === 0 && pending.length === 0 ? (
        <p className="mt-6 text-center text-sm text-muted">No photos yet.</p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={items.map((m) => m.id)} strategy={rectSortingStrategy}>
            <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
              {items.map((m, i) => (
                <SortablePhoto key={m.id} media={m} index={i} onRemove={() => remove(m)} onSaved={(patch) => setItems((list) => list.map((x) => (x.id === m.id ? { ...x, ...patch } : x)))} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      <LibraryPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        kind="image"
        onPick={(m) => attach([{ media: m, alt: m.altText, caption: m.caption ?? "" }])}
      />
    </div>
  );
}

function SortablePhoto({ media, index, onRemove, onSaved }: { media: Media; index: number; onRemove: () => void; onSaved: (patch: Partial<Media>) => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: media.id });
  const [editing, setEditing] = useState(false);
  const [alt, setAlt] = useState(media.altText);
  const [caption, setCaption] = useState(media.caption ?? "");
  const [saving, startSaving] = useTransition();

  const save = () =>
    startSaving(async () => {
      const r = await updateMediaAction({ id: media.id, altText: alt, caption });
      if (!r.ok) return void toast.error(r.error);
      onSaved({ altText: alt.trim(), caption: caption.trim() || null });
      setEditing(false);
      toast.success("Photo details saved");
    });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("overflow-hidden rounded-2xl border-2 border-line bg-surface", isDragging && "z-10 rotate-1 border-fg shadow-[6px_6px_0_0_var(--fg)]")}
    >
      <div className="relative aspect-[4/3] bg-fg/[0.04]">
        <SmartImage src={media.url} alt={media.altText} fill sizes="240px" className="object-cover" />
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reorder photo ${index + 1}: ${media.altText}`}
          className="absolute left-2 top-2 grid size-9 cursor-grab place-items-center rounded-lg border-2 border-fg bg-surface active:cursor-grabbing"
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
        <span className="absolute right-2 top-2 rounded-full bg-fg px-2 py-0.5 font-mono text-[10px] text-bg">{index + 1}</span>
      </div>
      {editing ? (
        <div className="space-y-2 p-3">
          <Label htmlFor={`alt-${media.id}`} className="text-xs">
            Alt text
          </Label>
          <Input id={`alt-${media.id}`} value={alt} onChange={(e) => setAlt(e.target.value)} className="h-9 text-sm" aria-invalid={!alt.trim() ? true : undefined} />
          <Label htmlFor={`cap-${media.id}`} className="text-xs">
            Caption
          </Label>
          <Input id={`cap-${media.id}`} value={caption} onChange={(e) => setCaption(e.target.value)} className="h-9 text-sm" />
          <div className="flex justify-end gap-1 pt-1">
            <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="ink" onClick={save} loading={saving} disabled={!alt.trim()}>
              {!saving && <Check aria-hidden />}
              Save
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-2 p-3">
          <p className="line-clamp-2 min-w-0 flex-1 text-xs" title={media.altText}>
            {media.altText}
            {media.caption && <span className="block text-muted">{media.caption}</span>}
          </p>
          <Button variant="ghost" size="icon" className="size-8" onClick={() => setEditing(true)} aria-label={`Edit details of photo ${index + 1}`}>
            <Pencil aria-hidden />
          </Button>
          <Button variant="ghost" size="icon" className="size-8 hover:text-[#b3301a]" onClick={onRemove} aria-label={`Remove photo ${index + 1}`}>
            <Trash2 aria-hidden />
          </Button>
        </div>
      )}
    </li>
  );
}
