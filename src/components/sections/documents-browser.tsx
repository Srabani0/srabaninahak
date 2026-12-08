"use client";

import { Download, Eye, FileText } from "lucide-react";
import { useMemo, useState } from "react";

import { DocumentViewer, type ViewableDocument } from "@/components/content/document-viewer";
import { SmartImage } from "@/components/ui/smart-image";
import { downloadUrl, isPdfUrl, pdfPreviewUrl } from "@/lib/cloudinary/loader";
import { cn, formatDate } from "@/lib/utils";

export interface DocumentCard {
  id: string;
  title: string;
  category: string;
  description: string | null;
  fileUrl: string;
  format: string | null;
  issuedBy: string | null;
  issuedDate: string | null;
}

/** Category tabs → cards with preview thumbnails → inline viewer + download. */
export function DocumentsBrowser({ documents }: { documents: DocumentCard[] }) {
  const categories = useMemo(() => [...new Set(documents.map((d) => d.category))], [documents]);
  const [category, setCategory] = useState("");
  const [viewing, setViewing] = useState<ViewableDocument | null>(null);
  const list = category ? documents.filter((d) => d.category === category) : documents;

  return (
    <>
      <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
        {["", ...categories].map((c) => (
          <button
            key={c || "all"}
            type="button"
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
            className={cn("rounded-full border-2 px-4 py-2 text-sm font-medium transition-colors", category === c ? "border-fg bg-fg text-bg" : "border-line hover:border-fg")}
          >
            {c || "All"}
          </button>
        ))}
      </div>

      <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((d) => {
          const pdf = isPdfUrl(d.fileUrl, d.format);
          const thumb = pdf ? pdfPreviewUrl(d.fileUrl, 640) : d.fileUrl;
          return (
            <li key={d.id} className="flex flex-col rounded-3xl border-2 border-fg bg-surface shadow-ink-sm">
              <button
                type="button"
                data-cursor="View"
                onClick={() => setViewing({ title: d.title, url: d.fileUrl, format: d.format })}
                className="group relative aspect-[4/3] overflow-hidden rounded-t-[22px] border-b-2 border-fg bg-paper"
                aria-label={`Preview ${d.title}`}
              >
                {thumb !== d.fileUrl || !pdf ? (
                  <SmartImage src={thumb} alt="" fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                ) : (
                  <span className="grid h-full place-items-center">
                    <FileText className="size-14 text-muted" aria-hidden />
                  </span>
                )}
                <span className="absolute inset-0 grid place-items-center bg-fg/0 opacity-0 transition-all group-hover:bg-fg/40 group-hover:opacity-100">
                  <Eye className="size-8 text-bg" aria-hidden />
                </span>
              </button>
              <div className="flex flex-1 flex-col p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{d.category}</p>
                <h2 className="mt-2 text-xl font-bold">{d.title}</h2>
                <p className="mt-1 text-sm text-muted">{[d.issuedBy, formatDate(d.issuedDate)].filter(Boolean).join(" · ")}</p>
                <a href={downloadUrl(d.fileUrl)} download className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold hover:text-accent-ink">
                  <Download className="size-4" aria-hidden /> Download
                </a>
              </div>
            </li>
          );
        })}
      </ul>
      <DocumentViewer doc={viewing} open={viewing !== null} onClose={() => setViewing(null)} />
    </>
  );
}
