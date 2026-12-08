"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

import { getLenis } from "@/components/animations/smooth-scroll";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  label: string;
  children: React.ReactNode;
  className?: string;
  /** Extra key handling (e.g. arrows in a lightbox). */
  onKeyDown?: (e: KeyboardEvent) => void;
  tone?: "dark" | "paper";
}

/**
 * Accessible modal dialog: portal, focus moved in and restored on close, Tab trapped inside,
 * Escape closes, page (and Lenis) scroll locked while open.
 */
export function Modal({ open, onClose, label, children, className, onKeyDown, tone = "dark" }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null);
  const onKeyRef = useRef(onKeyDown);
  const onCloseRef = useRef(onClose);
  onKeyRef.current = onKeyDown;
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    getLenis()?.stop();
    (ref.current?.querySelector<HTMLElement>("[data-autofocus]") ?? ref.current?.querySelector<HTMLElement>("button"))?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab" && ref.current) {
        const focusables = [...ref.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex='-1'])")];
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
      onKeyRef.current?.(e);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      getLenis()?.start();
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className={cn(
        "fixed inset-0 z-[95] flex flex-col",
        tone === "dark" ? "bg-[#0b0d11]/95 text-[#ece8df]" : "bg-bg/95 text-fg",
        "animate-[fade-in_0.25s_ease-out] backdrop-blur-sm",
        className,
      )}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-4 top-4 z-10 grid size-11 place-items-center rounded-full border-2 border-current/40 transition-colors hover:border-current"
      >
        <X className="size-5" aria-hidden />
      </button>
      {children}
    </div>,
    document.body,
  );
}
