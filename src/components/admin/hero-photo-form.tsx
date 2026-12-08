"use client";

import { ExternalLink, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { saveHeroPhotoAction } from "@/app/admin/(dashboard)/hero/actions";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import type { ImageValue } from "@/lib/admin/fields";
import { cn, formatDate } from "@/lib/utils";
import { HERO_PHOTO_POSITIONS, type HeroPhotoPosition } from "@/types/content";

import { ImageField } from "./fields/asset-fields";

interface HeroPhotoValue extends ImageValue {
  position: HeroPhotoPosition;
}

const POSITION_CLASS: Record<HeroPhotoPosition, string> = { top: "object-top", center: "object-center", bottom: "object-bottom" };
const POSITION_LABEL: Record<HeroPhotoPosition, string> = { top: "Top", center: "Centre", bottom: "Bottom" };

interface Props {
  initial: HeroPhotoValue;
  /** The Settings profile photo, used on the home page when no hero photo is set. */
  fallback: { url: string; alt: string } | null;
  ownerName: string;
  caption: string;
  updatedAt: string | null;
}

export function HeroPhotoForm({ initial, fallback, ownerName, caption, updatedAt }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(initial);
  const [value, setValue] = useState(initial);
  const [errors, setErrors] = useState<{ url?: string; alt?: string }>({});
  const formRef = useRef<HTMLFormElement>(null);

  const dirty = JSON.stringify(value) !== JSON.stringify(saved);

  useEffect(() => {
    if (!dirty) return;
    const guard = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.url && !value.alt.trim()) {
      setErrors({ alt: "Describe the photo for screen readers" });
      document.getElementById("hero-photo-alt")?.focus();
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await saveHeroPhotoAction(value);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Saved");
      setSaved(value);
      router.refresh();
    });
  };

  // What the home page will actually show once saved.
  const shown = value.url ? { url: value.url, alt: value.alt, position: value.position } : fallback ? { ...fallback, position: "center" as const } : null;
  const usingFallback = !value.url && Boolean(fallback);

  return (
    <div className="max-w-6xl">
      <p className="font-hand text-2xl text-accent-ink">say cheese</p>
      <h1 className="text-3xl font-bold sm:text-4xl">Hero photo</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        The portrait in the polaroid at the top of your home page. Upload, drag in or paste (Ctrl+V / ⌘V) a new one any time to replace it — a portrait (4:5) photo at least
        1000px tall looks sharpest.
      </p>

      <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-8">
          <section className="rounded-3xl border-2 border-fg bg-surface p-5 shadow-ink-sm sm:p-6">
            <ImageField
              id="hero-photo"
              label="Photo"
              folder="site"
              withAlt
              value={value}
              onChange={(img) => {
                setValue((v) => ({ ...v, ...img }));
                setErrors({});
              }}
              errors={errors}
              help={
                fallback
                  ? "Remove it and save to go back to your profile photo from Settings."
                  : "Uploads go to your Cloudinary media library — you can reuse them anywhere."
              }
            />
          </section>

          <section className="rounded-3xl border-2 border-fg bg-surface p-5 shadow-ink-sm sm:p-6">
            <fieldset disabled={!value.url}>
              <legend className="text-sm font-semibold">Keep in frame</legend>
              <p className="mt-1 text-xs text-muted">The photo is cropped to the polaroid&apos;s 4:5 shape. Choose which part stays visible.</p>
              <div className="mt-3 inline-flex rounded-full border-2 border-fg p-0.5">
                {HERO_PHOTO_POSITIONS.map((p) => (
                  <label
                    key={p}
                    className={cn(
                      "cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition-colors has-[:focus-visible]:shadow-[0_0_0_3px_var(--accent)]",
                      value.position === p ? "bg-fg text-bg" : "hover:bg-fg/10",
                      !value.url && "cursor-not-allowed opacity-50",
                    )}
                  >
                    <input type="radio" name="hero-position" value={p} checked={value.position === p} onChange={() => setValue((v) => ({ ...v, position: p }))} className="sr-only" />
                    {POSITION_LABEL[p]}
                  </label>
                ))}
              </div>
            </fieldset>
          </section>
        </div>

        <aside className="order-first space-y-4 lg:order-none lg:sticky lg:top-6 lg:self-start">
          <div className="bg-dots dark:bg-blueprint rounded-3xl border-2 border-line p-8">
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Live preview</p>
            <div className="polaroid tape relative mx-auto max-w-[240px] rotate-[2.5deg] rounded-sm">
              <div className="relative aspect-[4/5] overflow-hidden bg-paper">
                {shown ? (
                  <SmartImage src={shown.url} alt={shown.alt || `Portrait of ${ownerName}`} fill sizes="240px" className={cn("object-cover", POSITION_CLASS[shown.position])} />
                ) : (
                  <p className="grid h-full place-items-center p-4 text-center font-hand text-xl text-ink/60">no photo yet</p>
                )}
              </div>
              <p className="absolute inset-x-0 bottom-3 text-center font-hand text-xl text-ink">{caption}</p>
            </div>
            {usingFallback && <p className="mt-5 text-center text-xs text-muted">Showing your profile photo from Settings.</p>}
          </div>

          <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-fg bg-surface p-3 lg:static lg:rounded-2xl lg:border-2 lg:p-4">
            <Button type="submit" loading={pending} disabled={!dirty} className="w-full">
              {!pending && <Save aria-hidden />}
              Save hero photo
            </Button>
            <p className="mt-2 text-center font-mono text-[11px] text-muted" aria-live="polite">
              {dirty ? "Unsaved changes" : updatedAt ? `Saved ${formatDate(updatedAt)}` : "Not saved yet"}
            </p>
            <a href="/" target="_blank" rel="noopener" className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted hover:text-fg">
              View home page <ExternalLink className="size-3" aria-hidden />
            </a>
          </div>
        </aside>
      </form>
      <div className="h-24 lg:hidden" aria-hidden />
    </div>
  );
}
