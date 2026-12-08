"use client";

import { FileText, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { SmartImage } from "@/components/ui/smart-image";
import type { Media } from "@/db/schema";
import { listLibraryAction } from "@/lib/admin/media-actions";
import { cn } from "@/lib/utils";

interface LibraryPickerProps {
  open: boolean;
  onClose: () => void;
  kind: "image" | "file";
  onPick: (item: Media) => void;
}

/** Choose an existing upload from the media library. */
export function LibraryPicker({ open, onClose, kind, onPick }: LibraryPickerProps) {
  const [items, setItems] = useState<Media[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setItems(null);
    setError(null);
    listLibraryAction(kind === "image" ? "image" : "all").then((res) => {
      if (cancelled) return;
      if (res.ok) setItems(res.data);
      else setError(res.error);
    });
    return () => {
      cancelled = true;
    };
  }, [open, kind]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!items || !q) return items;
    return items.filter((m) => `${m.altText} ${m.caption ?? ""} ${m.format ?? ""}`.toLowerCase().includes(q));
  }, [items, query]);

  return (
    <Modal open={open} onClose={onClose} label="Media library" tone="paper" className="items-center justify-center p-4">
      <div className="flex max-h-[85dvh] w-full max-w-4xl flex-col rounded-3xl border-2 border-fg bg-surface shadow-[6px_6px_0_0_var(--fg)]">
        <div className="border-b border-line p-6 pr-20">
          <h2 className="text-xl font-bold">Choose from library</h2>
          <div className="relative mt-4">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input data-autofocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by alt text or caption…" className="pl-11" aria-label="Search library" />
          </div>
        </div>
        <div className="min-h-[200px] overflow-y-auto p-6" data-lenis-prevent>
          {error && <p className="text-sm text-[#b3301a]">{error}</p>}
          {!error && !filtered && <p className="text-sm text-muted">Loading…</p>}
          {filtered && filtered.length === 0 && (
            <p className="text-sm text-muted">{query ? "Nothing matches that search." : "The library is empty — upload something first."}</p>
          )}
          {filtered && filtered.length > 0 && (
            <ul className={cn("grid gap-4", "grid-cols-2 sm:grid-cols-4")}>
              {filtered.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(m);
                      onClose();
                    }}
                    className="group w-full overflow-hidden rounded-xl border-2 border-line text-left transition-colors hover:border-fg focus-visible:border-fg"
                  >
                    {m.resourceType === "image" && m.format?.toLowerCase() !== "pdf" ? (
                      <span className="relative block aspect-[4/3] bg-fg/[0.04]">
                        <SmartImage src={m.url} alt="" fill sizes="200px" className="object-cover" />
                      </span>
                    ) : (
                      <span className="flex items-center gap-3 p-3">
                        <FileText className="size-6 shrink-0 text-muted" aria-hidden />
                        <span className="font-mono text-xs uppercase">{m.format ?? "file"}</span>
                      </span>
                    )}
                    <span className="block truncate px-3 py-2 text-xs">{m.altText}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
}
