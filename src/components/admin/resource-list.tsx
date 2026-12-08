"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Eye, GripVertical, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { buttonVariants, Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SmartImage } from "@/components/ui/smart-image";
import { bulkResourceAction, deleteResourceAction, reorderResourceAction, toggleResourceAction } from "@/lib/admin/actions";
import { publicUrl, RESOURCES, type ResourceKey } from "@/lib/admin/resources";
import { cn, formatDate } from "@/lib/utils";

import { useConfirm } from "./confirm";

export interface ListRow {
  id: string;
  title: string;
  subtitle: string;
  thumb: string | null;
  slug: string | null;
  live: boolean;
  featured: boolean;
  updatedAt: string;
}

type Filter = "all" | "live" | "hidden" | "featured";

export function ResourceList({ resourceKey, rows: initialRows }: { resourceKey: ResourceKey; rows: ListRow[] }) {
  const config = RESOURCES[resourceKey];
  const router = useRouter();
  const confirm = useConfirm();
  const [rows, setRows] = useState(initialRows);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, startBusy] = useTransition();

  // Keep local state in sync after server refreshes.
  const [lastInitial, setLastInitial] = useState(initialRows);
  if (initialRows !== lastInitial) {
    setLastInitial(initialRows);
    setRows(initialRows);
    setSelected(new Set());
  }

  const liveLabel = config.visibility === "status" ? "Published" : "Public";
  const hiddenLabel = config.visibility === "status" ? "Draft" : "Hidden";

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "live" && !r.live) return false;
      if (filter === "hidden" && r.live) return false;
      if (filter === "featured" && !r.featured) return false;
      return !q || `${r.title} ${r.subtitle}`.toLowerCase().includes(q);
    });
  }, [rows, query, filter]);

  const canReorder = config.sortable && filter === "all" && !query.trim();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const previous = rows;
    const next = arrayMove(rows, rows.findIndex((r) => r.id === active.id), rows.findIndex((r) => r.id === over.id));
    setRows(next);
    void reorderResourceAction(resourceKey, next.map((r) => r.id)).then((res) => {
      if (res.ok) toast.success("Order saved");
      else {
        setRows(previous);
        toast.error(res.error);
      }
    });
  };

  const toggle = async (row: ListRow, field: "live" | "featured") => {
    const value = field === "live" ? !row.live : !row.featured;
    const previous = rows;
    setRows((list) => list.map((r) => (r.id === row.id ? { ...r, [field]: value } : r)));
    const serverField = field === "featured" ? "isFeatured" : config.visibility === "status" ? "status" : "isPublic";
    const res = await toggleResourceAction(resourceKey, row.id, serverField, value);
    if (!res.ok) {
      setRows(previous);
      toast.error(res.error);
    } else {
      toast.success(field === "featured" ? (value ? "Featured" : "Unfeatured") : value ? `${liveLabel}` : `Moved to ${hiddenLabel.toLowerCase()}`);
    }
  };

  const remove = async (row: ListRow) => {
    const ok = await confirm({ title: `Delete “${row.title}”?`, body: "This can't be undone.", confirmLabel: "Delete", danger: true });
    if (!ok) return;
    const res = await deleteResourceAction(resourceKey, row.id);
    if (!res.ok) return void toast.error(res.error);
    setRows((list) => list.filter((r) => r.id !== row.id));
    toast.success(res.message ?? "Deleted");
  };

  const bulk = async (op: "publish" | "unpublish" | "delete") => {
    const ids = [...selected];
    if (op === "delete") {
      const ok = await confirm({ title: `Delete ${ids.length} item${ids.length === 1 ? "" : "s"}?`, body: "This can't be undone.", confirmLabel: "Delete all", danger: true });
      if (!ok) return;
    }
    startBusy(async () => {
      const res = await bulkResourceAction(resourceKey, ids, op);
      if (!res.ok) return void toast.error(res.error);
      toast.success(res.message ?? "Done");
      setSelected(new Set());
      router.refresh();
    });
  };

  const allVisibleSelected = visible.length > 0 && visible.every((r) => selected.has(r.id));
  const filters: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: rows.length },
    { key: "live", label: liveLabel, count: rows.filter((r) => r.live).length },
    { key: "hidden", label: hiddenLabel, count: rows.filter((r) => !r.live).length },
    ...(config.hasFeatured ? [{ key: "featured" as const, label: "Featured", count: rows.filter((r) => r.featured).length }] : []),
  ];

  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-hand text-2xl text-accent-ink">manage ✎</p>
          <h1 className="text-3xl font-bold sm:text-4xl">{config.label}</h1>
          <p className="mt-1 text-sm text-muted">{config.description}</p>
        </div>
        <Link href={`/admin/${resourceKey}/new`} className={buttonVariants()}>
          <Plus aria-hidden />
          New {config.singular.toLowerCase()}
        </Link>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${config.label.toLowerCase()}…`} aria-label={`Search ${config.label}`} className="h-11 pl-11" />
        </div>
        <div role="tablist" aria-label="Filter" className="flex flex-wrap gap-1 rounded-xl border-2 border-line p-1">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={cn("rounded-lg px-3 py-1.5 text-sm font-medium transition-colors", filter === f.key ? "bg-fg text-bg" : "text-muted hover:text-fg")}
            >
              {f.label} <span className="font-mono text-xs opacity-70">{f.count}</span>
            </button>
          ))}
        </div>
      </div>

      {selected.size > 0 && (
        <div role="region" aria-label="Bulk actions" className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border-2 border-fg bg-accent/15 px-4 py-3">
          <span className="mr-auto text-sm font-semibold">{selected.size} selected</span>
          <Button size="sm" variant="outline" onClick={() => bulk("publish")} disabled={busy}>
            {config.visibility === "status" ? "Publish" : "Make public"}
          </Button>
          <Button size="sm" variant="outline" onClick={() => bulk("unpublish")} disabled={busy}>
            {config.visibility === "status" ? "Unpublish" : "Hide"}
          </Button>
          <Button size="sm" variant="danger" onClick={() => bulk("delete")} loading={busy}>
            Delete
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="mt-10 rounded-3xl border-2 border-dashed border-line px-6 py-16 text-center">
          <p className="font-hand text-3xl text-accent-ink">blank page…</p>
          <p className="mt-2 text-muted">No {config.label.toLowerCase()} yet.</p>
          <Link href={`/admin/${resourceKey}/new`} className={cn(buttonVariants({ variant: "outline" }), "mt-6")}>
            <Plus aria-hidden />
            Create the first one
          </Link>
        </div>
      ) : visible.length === 0 ? (
        <p className="mt-10 text-center text-muted">Nothing matches these filters.</p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-3xl border-2 border-fg bg-surface shadow-[5px_5px_0_0_var(--fg)]">
          <div className="flex items-center gap-3 border-b border-line px-4 py-3 font-mono text-[11px] uppercase tracking-widest text-muted">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={() => setSelected(allVisibleSelected ? new Set() : new Set(visible.map((r) => r.id)))}
              aria-label="Select all"
              className="size-4 accent-[var(--accent)]"
            />
            <span className="flex-1">{canReorder ? "Drag to reorder" : config.sortable ? "Clear search & filters to reorder" : "Newest first"}</span>
            <span className="hidden w-28 sm:block">Updated</span>
            <span className="w-24 text-center">{liveLabel}</span>
            {config.hasFeatured && <span className="hidden w-14 text-center sm:block">Star</span>}
            <span className="w-28 text-right">Actions</span>
          </div>
          <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd}>
            <SortableContext items={visible.map((r) => r.id)} strategy={verticalListSortingStrategy} disabled={!canReorder}>
              <ul>
                {visible.map((row) => (
                  <Row
                    key={row.id}
                    row={row}
                    resourceKey={resourceKey}
                    draggable={canReorder}
                    selected={selected.has(row.id)}
                    onSelect={() =>
                      setSelected((s) => {
                        const n = new Set(s);
                        if (n.has(row.id)) n.delete(row.id);
                        else n.add(row.id);
                        return n;
                      })
                    }
                    onToggle={(f) => toggle(row, f)}
                    onDelete={() => remove(row)}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </div>
      )}
    </div>
  );
}

function Row({
  row,
  resourceKey,
  draggable,
  selected,
  onSelect,
  onToggle,
  onDelete,
}: {
  row: ListRow;
  resourceKey: ResourceKey;
  draggable: boolean;
  selected: boolean;
  onSelect: () => void;
  onToggle: (f: "live" | "featured") => void;
  onDelete: () => void;
}) {
  const config = RESOURCES[resourceKey];
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: row.id, disabled: !draggable });
  const viewHref = row.live ? publicUrl(config, row.slug) : config.previewable && row.slug ? `/api/preview?path=${encodeURIComponent(publicUrl(config, row.slug))}` : null;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex items-center gap-3 border-b border-line bg-surface px-4 py-3 last:border-b-0",
        isDragging && "relative z-10 border-fg shadow-[0_8px_0_0_var(--fg)]",
        selected && "bg-accent/[0.07]",
      )}
    >
      <input type="checkbox" checked={selected} onChange={onSelect} aria-label={`Select ${row.title}`} className="size-4 accent-[var(--accent)]" />
      {draggable && (
        <button ref={setActivatorNodeRef} type="button" {...attributes} {...listeners} aria-label={`Reorder ${row.title}`} className="-ml-1 grid size-8 shrink-0 cursor-grab place-items-center rounded-lg text-muted hover:bg-fg/[0.06] hover:text-fg active:cursor-grabbing">
          <GripVertical className="size-4" aria-hidden />
        </button>
      )}
      {config.thumbField !== undefined && (
        <span className="relative hidden size-12 shrink-0 overflow-hidden rounded-lg border border-line bg-fg/[0.04] sm:block">
          {row.thumb && <SmartImage src={row.thumb} alt="" fill sizes="48px" className="object-cover" />}
        </span>
      )}
      <Link href={`/admin/${resourceKey}/${row.id}`} className="min-w-0 flex-1 rounded-md">
        <span className="block truncate font-semibold hover:underline">{row.title}</span>
        {row.subtitle && <span className="block truncate text-xs text-muted">{row.subtitle}</span>}
      </Link>
      <span className="hidden w-28 font-mono text-xs text-muted sm:block">{formatDate(row.updatedAt)}</span>
      <span className="flex w-24 justify-center">
        <button
          type="button"
          role="switch"
          aria-checked={row.live}
          aria-label={`${config.visibility === "status" ? "Published" : "Public"}: ${row.title}`}
          onClick={() => onToggle("live")}
          className={cn(
            "rounded-full border-2 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors",
            row.live ? "border-teal bg-teal/10 text-teal" : "border-dashed border-line text-muted hover:border-fg/50",
          )}
        >
          {row.live ? (config.visibility === "status" ? "live" : "public") : config.visibility === "status" ? "draft" : "hidden"}
        </button>
      </span>
      {config.hasFeatured && (
        <span className="hidden w-14 justify-center sm:flex">
          <button type="button" aria-pressed={row.featured} aria-label={`Feature ${row.title}`} onClick={() => onToggle("featured")} className="grid size-8 place-items-center rounded-lg hover:bg-fg/[0.06]">
            <Star className={cn("size-4", row.featured ? "fill-accent text-accent-ink" : "text-muted")} aria-hidden />
          </button>
        </span>
      )}
      <span className="flex w-28 justify-end gap-0.5">
        {viewHref && (
          <a href={viewHref} target="_blank" rel="noopener" aria-label={row.live ? `View ${row.title}` : `Preview ${row.title}`} title={row.live ? "View" : "Preview draft"} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-fg/[0.06] hover:text-fg">
            <Eye className="size-4" aria-hidden />
          </a>
        )}
        <Link href={`/admin/${resourceKey}/${row.id}`} aria-label={`Edit ${row.title}`} title="Edit" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-fg/[0.06] hover:text-fg">
          <Pencil className="size-4" aria-hidden />
        </Link>
        <button type="button" onClick={onDelete} aria-label={`Delete ${row.title}`} title="Delete" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-[#d93a1f]/10 hover:text-[#b3301a]">
          <Trash2 className="size-4" aria-hidden />
        </button>
      </span>
    </li>
  );
}
