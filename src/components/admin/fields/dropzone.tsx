"use client";

import { ClipboardPaste, UploadCloud } from "lucide-react";
import { useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { PASTE_HINT, pasteFromButton, usePasteTarget } from "../paste";

interface DropzoneProps {
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  onFiles: (files: File[]) => void;
  title?: string;
  hint?: string;
  className?: string;
  compact?: boolean;
  /** Show the paste hint and Paste button (default true). */
  paste?: boolean;
  /**
   * Register this dropzone for Ctrl/⌘+V (default true). Set false when a parent component
   * registers its own paste target around the dropzone (e.g. an image field that can also replace).
   */
  pasteTarget?: boolean;
}

/** Click-or-drop file target. Keyboard accessible (it's a real button over a hidden input). */
export function Dropzone({ accept, multiple, disabled, onFiles, title, hint, className, compact, paste = true, pasteTarget = true }: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const hintId = useId();
  const pasteRef = usePasteTarget({ accept, multiple, onFiles, enabled: paste && pasteTarget && !disabled });

  const take = (list: FileList | null) => {
    const files = list ? [...list] : [];
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };

  return (
    <div
      ref={pasteRef}
      onDragOver={(e) => {
        if (disabled) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (!disabled) take(e.dataTransfer.files);
      }}
      className={cn(
        "relative rounded-2xl border-2 border-dashed transition-colors",
        over ? "border-accent bg-accent/10" : "border-line hover:border-fg/50",
        disabled && "pointer-events-none opacity-60",
        className,
      )}
    >
      <button
        type="button"
        disabled={disabled}
        aria-describedby={hint ? hintId : undefined}
        onClick={() => inputRef.current?.click()}
        className={cn("flex w-full flex-col items-center justify-center gap-2 text-center", compact ? "px-4 py-5" : "px-6 py-10")}
      >
        <UploadCloud className={cn("text-muted", compact ? "size-6" : "size-8")} aria-hidden />
        <span className="text-sm font-semibold">{title ?? (multiple ? "Drop files or click to upload" : "Drop a file or click to upload")}</span>
        {(hint || paste) && (
          <span id={hintId} className="text-xs text-muted">
            {hint}
            {paste && <span className="block">or paste a copied image / screenshot ({PASTE_HINT})</span>}
          </span>
        )}
      </button>
      {paste && <PasteButton accept={accept} multiple={multiple} onFiles={onFiles} disabled={disabled} className="absolute right-2 top-2" />}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        tabIndex={-1}
        className="sr-only"
        aria-hidden
        onChange={(e) => {
          take(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

/** Reads an image from the clipboard on click (Clipboard API); Ctrl/⌘+V works without it. */
export function PasteButton({
  accept,
  multiple,
  onFiles,
  disabled,
  className,
}: {
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => void pasteFromButton(accept, Boolean(multiple), onFiles)}
      title={`Paste from clipboard (${PASTE_HINT})`}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-muted transition-colors hover:border-fg hover:text-fg focus-visible:shadow-[3px_3px_0_0_var(--accent)] disabled:opacity-50",
        className,
      )}
    >
      <ClipboardPaste className="size-3.5" aria-hidden />
      Paste
    </button>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(value * 100);
  return (
    <div>
      <div className="mb-1 flex justify-between gap-3 text-xs">
        <span className="truncate">{label}</span>
        <span className="font-mono text-muted">{pct}%</span>
      </div>
      <div role="progressbar" aria-label={`Uploading ${label}`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full border border-fg/30 bg-fg/[0.05]">
        <div className="h-full bg-accent transition-[width] duration-200" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
