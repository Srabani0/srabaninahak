"use client";

import { Download, FileText } from "lucide-react";
import { useState } from "react";

import { Modal } from "@/components/ui/modal";
import { SmartImage } from "@/components/ui/smart-image";
import { downloadUrl, isPdfUrl } from "@/lib/cloudinary/loader";
import { cn } from "@/lib/utils";

export interface ViewableDocument {
  title: string;
  url: string;
  format?: string | null;
}

/** Opens a certificate/document (PDF inline via the browser viewer, or an image) with a download link. */
export function DocumentViewer({ doc, open, onClose }: { doc: ViewableDocument | null; open: boolean; onClose: () => void }) {
  return (
    <Modal open={open && doc !== null} onClose={onClose} label={doc ? `Document: ${doc.title}` : "Document"}>
      {doc && (
        <>
          <div className="flex items-center justify-between gap-4 px-5 py-4 pr-20 sm:px-8">
            <p className="truncate font-display text-lg font-bold">{doc.title}</p>
            <a href={downloadUrl(doc.url)} download className="inline-flex shrink-0 items-center gap-2 rounded-full border-2 border-current/50 px-4 py-2 text-sm font-medium hover:border-current">
              <Download className="size-4" aria-hidden /> Download
            </a>
          </div>
          <div className="relative flex-1 px-3 pb-3 sm:px-8 sm:pb-8">
            {isPdfUrl(doc.url, doc.format) ? (
              <iframe src={`${doc.url}#view=FitH`} title={doc.title} className="h-full w-full rounded-xl bg-white" />
            ) : (
              <SmartImage src={doc.url} alt={doc.title} fill sizes="100vw" className="object-contain" />
            )}
          </div>
        </>
      )}
    </Modal>
  );
}

/** Button + viewer in one, for single documents (e.g. a certificate on an achievement page). */
export function ViewDocumentButton({ doc, label = "View certificate", className }: { doc: ViewableDocument; label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        data-cursor="Open"
        onClick={() => setOpen(true)}
        className={cn("inline-flex items-center gap-2 rounded-full border-2 border-fg px-5 py-2.5 font-medium transition-colors hover:bg-fg hover:text-bg", className)}
      >
        <FileText className="size-4" aria-hidden /> {label}
      </button>
      <DocumentViewer doc={doc} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
