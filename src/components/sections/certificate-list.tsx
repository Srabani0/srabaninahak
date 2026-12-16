"use client";

import { Eye, FileText } from "lucide-react";
import { useState } from "react";

import { DocumentViewer, type ViewableDocument } from "@/components/content/document-viewer";
import { SmartImage } from "@/components/ui/smart-image";
import { isCloudinaryUrl, isPdfUrl, pdfPreviewUrl } from "@/lib/cloudinary/loader";

export interface Certificate {
  id: string;
  url: string;
  title: string;
  caption: string | null;
  format: string | null;
}

/** Certificate thumbnails (first page for PDFs) that open full size with a download button. */
export function CertificateList({ items }: { items: Certificate[] }) {
  const [viewing, setViewing] = useState<ViewableDocument | null>(null);
  if (items.length === 0) return null;

  return (
    <div className="mt-7 border-t-2 border-dashed border-line pt-6">
      <h3 className="font-hand text-2xl text-accent-ink">{items.length === 1 ? "certificate" : "certificates"}</h3>
      <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((c) => {
          const pdf = isPdfUrl(c.url, c.format);
          return (
            <li key={c.id}>
              <button type="button" data-cursor="View" onClick={() => setViewing(c)} className="group block w-full text-left" aria-label={`View certificate: ${c.title}`}>
                <span className="relative block aspect-[4/3] overflow-hidden rounded-xl border-2 border-fg bg-paper">
                  {pdf && !isCloudinaryUrl(c.url) ? (
                    <FileText className="absolute inset-0 m-auto size-10 text-muted" aria-hidden />
                  ) : (
                    <SmartImage src={pdf ? pdfPreviewUrl(c.url, 640) : c.url} alt="" fill sizes="(min-width: 1024px) 260px, (min-width: 640px) 30vw, 45vw" className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]" />
                  )}
                  <span className="absolute bottom-2 right-2 grid size-8 place-items-center rounded-full border-2 border-fg bg-surface">
                    <Eye className="size-4" aria-hidden />
                  </span>
                </span>
                <span className="mt-2 block text-sm font-semibold">{c.title}</span>
                {c.caption && <span className="block text-sm text-muted">{c.caption}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <DocumentViewer doc={viewing} open={viewing !== null} onClose={() => setViewing(null)} />
    </div>
  );
}
