"use client";

import { FileText, ImagePlus, Library, Link2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { SmartImage } from "@/components/ui/smart-image";
import type { FileValue, ImageValue } from "@/lib/admin/fields";
import { isPdfUrl, pdfPreviewUrl } from "@/lib/cloudinary/loader";

import { usePasteTarget } from "../paste";
import { uploadFile, validateFile } from "../upload";
import { Dropzone, PasteButton, ProgressBar } from "./dropzone";
import { LibraryPicker } from "./library-picker";

function UrlEntry({ onSubmit, kind }: { onSubmit: (url: string) => void; kind: "image" | "file" }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  if (!open) {
    return (
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <Link2 aria-hidden />
        Paste URL
      </Button>
    );
  }
  const submit = () => {
    const v = url.trim();
    if (!/^(https:\/\/|\/)/.test(v)) {
      toast.error("Use an https:// URL or a path starting with /");
      return;
    }
    onSubmit(v);
    setUrl("");
    setOpen(false);
  };
  return (
    <div className="flex w-full items-center gap-2">
      <Input
        autoFocus
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            submit();
          }
          if (e.key === "Escape") setOpen(false);
        }}
        placeholder={kind === "image" ? "https://…/photo.jpg" : "https://…/certificate.pdf"}
        aria-label={kind === "image" ? "Image URL" : "File URL"}
        className="h-10"
      />
      <Button type="button" size="sm" variant="ink" onClick={submit}>
        Use
      </Button>
    </div>
  );
}

/* ───────────────────────── Image ───────────────────────── */

interface ImageFieldProps {
  id: string;
  label: string;
  help?: string;
  folder: string;
  withAlt: boolean;
  value: ImageValue;
  onChange: (value: ImageValue) => void;
  errors?: { url?: string; alt?: string };
}

export function ImageField({ id, label, help, folder, withAlt, value, onChange, errors }: ImageFieldProps) {
  const [progress, setProgress] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const upload = async (file: File) => {
    const problem = validateFile(file, "image");
    if (problem) return void toast.error(problem);
    setProgress(0);
    try {
      const media = await uploadFile(file, folder, { onProgress: setProgress });
      // Alt text from a filename is only a placeholder; keep what the editor typed if anything.
      onChange({ url: media.url, publicId: media.publicId, alt: value.alt || "" });
      toast.success("Image uploaded — remember to describe it below");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setProgress(null);
    }
  };
  // Ctrl/⌘+V anywhere in this field uploads (or replaces) the image.
  const pasteRef = usePasteTarget({ accept: "image/*", enabled: progress === null, onFiles: (f) => f[0] && void upload(f[0]) });

  return (
    <div ref={pasteRef}>
      <Label htmlFor={value.url && withAlt ? `${id}-alt` : undefined}>{label}</Label>
      {value.url ? (
        <div className="grid gap-4 rounded-2xl border-2 border-line p-4 sm:grid-cols-[220px_1fr]">
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-fg/[0.04]">
            <SmartImage src={value.url} alt={value.alt || "Preview"} fill sizes="220px" className="object-cover" />
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            {withAlt && (
              <div>
                <Label htmlFor={`${id}-alt`} className="text-xs">
                  Alt text <span className="text-[#b3301a]">*</span>
                </Label>
                <Input
                  id={`${id}-alt`}
                  value={value.alt}
                  onChange={(e) => onChange({ ...value, alt: e.target.value })}
                  placeholder="What's in the picture? e.g. “Dashboard with a weekly progress chart”"
                  aria-invalid={errors?.alt ? true : undefined}
                  aria-describedby={`${id}-alt-error`}
                  className="h-10"
                />
                <FieldError id={`${id}-alt-error`} message={errors?.alt} />
              </div>
            )}
            <p className="truncate font-mono text-[11px] text-muted" title={value.url}>
              {value.url}
            </p>
            {progress !== null && <ProgressBar value={progress} label="Replacing image" />}
            <div className="mt-auto flex flex-wrap gap-2">
              <ReplaceButton disabled={progress !== null} onFile={upload} />
              <PasteButton accept="image/*" disabled={progress !== null} onFiles={(f) => f[0] && void upload(f[0])} className="h-9 border-0 text-sm" />
              <Button type="button" variant="ghost" size="sm" onClick={() => setPickerOpen(true)}>
                <Library aria-hidden />
                Library
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ url: "", publicId: null, alt: "" })}>
                <Trash2 aria-hidden />
                Remove
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {progress !== null ? (
            <div className="rounded-2xl border-2 border-dashed border-line p-6">
              <ProgressBar value={progress} label="Uploading image" />
            </div>
          ) : (
            <Dropzone accept="image/*" onFiles={(f) => f[0] && upload(f[0])} hint="PNG, JPG, WebP or SVG · up to 10 MB" compact pasteTarget={false} />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setPickerOpen(true)}>
              <Library aria-hidden />
              Choose from library
            </Button>
            <UrlEntry kind="image" onSubmit={(url) => onChange({ url, publicId: null, alt: value.alt })} />
          </div>
        </div>
      )}
      {help && <p className="mt-2 text-xs text-muted">{help}</p>}
      <FieldError id={`${id}-error`} message={errors?.url} />
      <LibraryPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        kind="image"
        onPick={(m) => onChange({ url: m.url, publicId: m.publicId, alt: value.alt || m.altText })}
      />
    </div>
  );
}

function ReplaceButton({ onFile, disabled }: { onFile: (f: File) => void; disabled?: boolean }) {
  return (
    <label className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border-2 border-fg px-3 text-sm font-medium transition-colors hover:bg-fg hover:text-bg focus-within:shadow-[3px_3px_0_0_var(--accent)] ${disabled ? "pointer-events-none opacity-55" : ""}`}>
      <ImagePlus className="size-4" aria-hidden />
      Replace
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
    </label>
  );
}

/* ───────────────────────── File ───────────────────────── */

interface FileFieldProps {
  id: string;
  label: string;
  help?: string;
  folder: string;
  accept: string;
  value: FileValue;
  onChange: (value: FileValue) => void;
  error?: string;
}

export function FileField({ id, label, help, folder, accept, value, onChange, error }: FileFieldProps) {
  const [progress, setProgress] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const upload = async (file: File) => {
    const problem = validateFile(file, "file");
    if (problem) return void toast.error(problem);
    setProgress(0);
    try {
      const media = await uploadFile(file, folder, { onProgress: setProgress });
      onChange({ url: media.url, publicId: media.publicId, format: media.format });
      toast.success("File uploaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setProgress(null);
    }
  };
  const pasteRef = usePasteTarget({ accept, enabled: progress === null, onFiles: (f) => f[0] && void upload(f[0]) });

  const pdf = value.url && isPdfUrl(value.url, value.format);

  return (
    <div ref={pasteRef}>
      <Label>{label}</Label>
      {value.url ? (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl border-2 border-line p-4">
          {pdf ? (
            <span className="relative block h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-line bg-white">
              <SmartImage src={pdfPreviewUrl(value.url, 200)} alt="" fill sizes="80px" className="object-cover object-top" />
            </span>
          ) : (
            <FileText className="size-10 shrink-0 text-muted" aria-hidden />
          )}
          <div className="min-w-0 flex-1">
            <a href={value.url} target="_blank" rel="noopener noreferrer" className="block truncate text-sm font-semibold underline decoration-dotted underline-offset-4">
              Open current file
            </a>
            <p className="mt-1 font-mono text-[11px] uppercase text-muted">{value.format ?? "file"}</p>
            {progress !== null && (
              <div className="mt-3">
                <ProgressBar value={progress} label="Replacing file" />
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <PasteButton accept={accept} disabled={progress !== null} onFiles={(f) => f[0] && void upload(f[0])} className="h-9 border-0 text-sm" />
            <Button type="button" variant="ghost" size="sm" onClick={() => setPickerOpen(true)}>
              <Library aria-hidden />
              Library
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ url: "", publicId: null, format: null })}>
              <Trash2 aria-hidden />
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {progress !== null ? (
            <div className="rounded-2xl border-2 border-dashed border-line p-6">
              <ProgressBar value={progress} label="Uploading file" />
            </div>
          ) : (
            <Dropzone accept={accept} onFiles={(f) => f[0] && upload(f[0])} hint="PDF or image · up to 20 MB" compact pasteTarget={false} />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setPickerOpen(true)}>
              <Library aria-hidden />
              Choose from library
            </Button>
            <UrlEntry kind="file" onSubmit={(url) => onChange({ url, publicId: null, format: null })} />
          </div>
        </div>
      )}
      {help && <p className="mt-2 text-xs text-muted">{help}</p>}
      <FieldError id={`${id}-error`} message={error} />
      <LibraryPicker open={pickerOpen} onClose={() => setPickerOpen(false)} kind="file" onPick={(m) => onChange({ url: m.url, publicId: m.publicId, format: m.format })} />
    </div>
  );
}
