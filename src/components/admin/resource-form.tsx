"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { EyeOff, ExternalLink, Eye, Globe, Rocket, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Controller, useForm, useWatch, type Resolver } from "react-hook-form";
import { toast } from "sonner";

import { BackLink } from "@/components/ui/back-link";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Media } from "@/db/schema";
import { deleteResourceAction, saveResourceAction } from "@/lib/admin/actions";
import type { Field, FormValues, Option } from "@/lib/admin/fields";
import { publicUrl, RESOURCES, type ResourceKey } from "@/lib/admin/resources";
import { resourceSchema } from "@/lib/admin/schema";
import { cn, formatDate, slugify } from "@/lib/utils";

import { useConfirm } from "./confirm";
import { Switch } from "./fields/basic-fields";
import { FormSections, flattenFormErrors } from "./fields/field-control";
import { MediaManager } from "./media-manager";

/* ───────────────────────── Form ───────────────────────── */

export interface ResourceFormProps {
  resourceKey: ResourceKey;
  id: string | null;
  initial: FormValues;
  relationOptions: Record<string, Option[]>;
  slug: string | null;
  updatedAt: string | null;
  media: Media[];
}

export function ResourceForm({ resourceKey, id, initial, relationOptions, slug, updatedAt, media }: ResourceFormProps) {
  const config = RESOURCES[resourceKey];
  const router = useRouter();
  const confirm = useConfirm();
  const [pending, startTransition] = useTransition();
  const [deleting, startDelete] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    getValues,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(resourceSchema(config)) as unknown as Resolver<FormValues>,
    defaultValues: initial,
    mode: "onTouched",
  });
  const flatErrors = flattenFormErrors(errors);

  /* Slug follows the title until edited by hand (new items only). */
  const slugField = config.sections.flatMap((s) => s.fields).find((f): f is Extract<Field, { kind: "slug" }> => f.kind === "slug");
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const slugFrom = slugField?.from;
  const source = useWatch({ control, name: slugFrom ?? "__none__" }) as string | undefined;
  useEffect(() => {
    if (!slugFrom || slugTouched || typeof source !== "string") return;
    const next = slugify(source);
    if (getValues("slug") !== next) setValue("slug", next, { shouldDirty: true, shouldValidate: Boolean(next) });
  }, [source, slugTouched, slugFrom, setValue, getValues]);

  /* Warn before leaving with unsaved changes. */
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  /* ⌘/Ctrl + S saves. */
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

  const onSubmit = handleSubmit(
    (values) =>
      startTransition(async () => {
        const result = await saveResourceAction(resourceKey, id, values);
        if (!result.ok) {
          for (const [path, message] of Object.entries(result.fieldErrors ?? {})) setError(path, { message });
          toast.error(result.error);
          return;
        }
        if (config.visibility === "status" && values.status !== "published") {
          // Drafts never appear on the site — say so loudly, with a one-click way out.
          toast.warning(`Saved as a draft — it's not on the website yet.`, {
            description: "Publish it to show it to visitors.",
            action: { label: "Publish now", onClick: () => publishNow() },
            duration: 10_000,
          });
        } else {
          toast.success(result.message ?? "Saved");
        }
        reset(values);
        if (!id) router.replace(`/admin/${resourceKey}/${result.data.id}`);
        else router.refresh();
      }),
    (errs) => {
      const n = Object.keys(flattenFormErrors(errs)).length;
      toast.error(`Please fix ${n} field${n === 1 ? "" : "s"} before saving`);
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid='true']")?.scrollIntoView({ behavior: "smooth", block: "center" }));
    },
  );

  /** Sets the status to Published and saves in one step. */
  const publishNow = () => {
    setValue("status", "published", { shouldDirty: true });
    formRef.current?.requestSubmit();
  };

  const onDelete = async () => {
    if (!id) return;
    const ok = await confirm({
      title: `Delete this ${config.singular.toLowerCase()}?`,
      body: config.mediaEntity ? `Its ${config.mediaLabel?.toLowerCase() ?? "photos"} are removed too (the files stay in the media library). This can't be undone.` : "This can't be undone.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    startDelete(async () => {
      const result = await deleteResourceAction(resourceKey, id);
      if (!result.ok) return void toast.error(result.error);
      toast.success(result.message ?? "Deleted");
      reset(initial); // clear dirty so the unload guard doesn't fire
      router.push(`/admin/${resourceKey}`);
    });
  };

  const statusValue = useWatch({ control, name: config.visibility === "status" ? "status" : "isPublic" });
  const isLive = config.visibility === "status" ? statusValue === "published" : Boolean(statusValue);
  const liveUrl = publicUrl(config, slug);
  const previewHref = config.previewable && slug ? `/api/preview?path=${encodeURIComponent(liveUrl)}` : null;

  return (
    <div className="max-w-6xl">
      <BackLink href={`/admin/${resourceKey}`} label={`All ${config.label.toLowerCase()}`} />
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-hand text-2xl text-accent-ink">{id ? "editing" : "new sketch"}</p>
          <h1 className="text-3xl font-bold sm:text-4xl">{id ? `Edit ${config.singular.toLowerCase()}` : `New ${config.singular.toLowerCase()}`}</h1>
        </div>
        {id && (
          <div className="flex flex-wrap gap-2">
            {previewHref && (
              <a href={previewHref} target="_blank" rel="noopener" className={buttonVariants({ variant: "outline", size: "sm" })}>
                <Eye aria-hidden />
                Preview{isDirty ? " (last save)" : ""}
              </a>
            )}
            {isLive && !previewHref && (
              <Link href={liveUrl} target="_blank" className={buttonVariants({ variant: "outline", size: "sm" })}>
                <ExternalLink aria-hidden />
                View on site
              </Link>
            )}
          </div>
        )}
      </div>

      <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-8">
          <FormSections
            sections={config.sections}
            control={control}
            errors={flatErrors}
            ctx={{
              relationOptions,
              richTextFolder: folderFor(resourceKey),
              slugSource: source,
              onSlugEdited: setSlugTouched,
            }}
          />
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="space-y-5 rounded-3xl border-2 border-fg bg-surface p-6 shadow-[5px_5px_0_0_var(--fg)]">
            <h2 className="font-mono text-xs uppercase tracking-widest text-muted">Publishing</h2>
            {config.visibility === "status" ? (
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <VisibilityChoice
                    name="status"
                    value={field.value === "published"}
                    onChange={(live) => field.onChange(live ? "published" : "draft")}
                    off={{ label: "Draft", icon: EyeOff, note: "Hidden from the website — only you can see it, using Preview." }}
                    on={{ label: "Published", icon: Globe, note: "Live on the website for everyone." }}
                  />
                )}
              />
            ) : (
              <Controller
                control={control}
                name="isPublic"
                render={({ field }) => (
                  <VisibilityChoice
                    name="isPublic"
                    value={Boolean(field.value)}
                    onChange={field.onChange}
                    off={{ label: "Hidden", icon: EyeOff, note: "Not listed on the website." }}
                    on={{ label: "Public", icon: Globe, note: "Listed on the website." }}
                  />
                )}
              />
            )}
            {config.hasFeatured && (
              <Controller
                control={control}
                name="isFeatured"
                render={({ field }) => <Switch id="f-isFeatured" checked={Boolean(field.value)} onChange={field.onChange} label="Featured" description={isLive ? "Highlighted on the home page" : "Highlighted on the home page once it’s live"} />}
              />
            )}
            {config.visibility === "status" && !isLive ? (
              <div className="space-y-2">
                <Button type="button" loading={pending} onClick={publishNow} className="w-full">
                  {!pending && <Rocket aria-hidden />}
                  {id ? "Publish" : `Create & publish`}
                </Button>
                <Button type="submit" variant="outline" disabled={pending} className="w-full">
                  <Save aria-hidden />
                  {id ? "Save as draft" : "Create as draft"}
                </Button>
              </div>
            ) : (
              <Button type="submit" loading={pending} className="w-full">
                {!pending && <Save aria-hidden />}
                {id ? "Save changes" : `Create ${config.singular.toLowerCase()}`}
              </Button>
            )}
            <p className="text-center font-mono text-[11px] text-muted">
              {isDirty ? "Unsaved changes · " : ""}
              <kbd className="rounded border border-line px-1">Ctrl</kbd>+<kbd className="rounded border border-line px-1">S</kbd>
            </p>
            {updatedAt && <p className="border-t border-line pt-4 text-xs text-muted">Last saved {formatDate(updatedAt)}</p>}
            {id && (
              <Button variant="ghost" size="sm" onClick={onDelete} loading={deleting} className="w-full text-[#b3301a] hover:bg-[#d93a1f]/10">
                {!deleting && <Trash2 aria-hidden />}
                Delete {config.singular.toLowerCase()}
              </Button>
            )}
          </div>
        </aside>
      </form>

      {config.mediaEntity && (
        <section className="mt-10 lg:mr-[332px]">
          {id ? (
            <MediaManager entityType={config.mediaEntity} entityId={id} title={config.mediaLabel ?? "Photos"} folder={folderFor(resourceKey)} initial={media} kind={config.mediaKind} />
          ) : (
            <p className="rounded-2xl border-2 border-dashed border-line p-6 text-sm text-muted">Save this {config.singular.toLowerCase()} first, then you can add {config.mediaLabel?.toLowerCase() ?? "photos"}.</p>
          )}
        </section>
      )}
    </div>
  );
}

/** Cloudinary folder per resource (must match the server's allowed folder list). */
function folderFor(key: ResourceKey): string {
  return ({ events: "leadership", experiences: "experience", skills: "library" } as Partial<Record<ResourceKey, string>>)[key] ?? key;
}

/* ───────────────────────── Visibility ───────────────────────── */

interface ChoiceSide {
  label: string;
  icon: typeof Globe;
  note: string;
}

/**
 * Two-option segmented control (Draft | Published). Both states are always visible, so the
 * current one can't be misread the way a single labelled switch can.
 */
function VisibilityChoice({ name, value, onChange, off, on }: { name: string; value: boolean; onChange: (live: boolean) => void; off: ChoiceSide; on: ChoiceSide }) {
  const current = value ? on : off;
  return (
    <fieldset>
      <legend className="sr-only">Visibility</legend>
      <div className="grid grid-cols-2 gap-1 rounded-2xl border-2 border-fg p-1">
        {[off, on].map((side, i) => {
          const selected = value === (i === 1);
          const Icon = side.icon;
          return (
            <label
              key={side.label}
              className={cn(
                "flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-sm font-semibold transition-colors has-[:focus-visible]:shadow-[0_0_0_3px_var(--accent)]",
                selected ? (i === 1 ? "bg-[#1f9d6b] text-white" : "bg-[#f2b134] text-[#2b1d00]") : "text-muted hover:bg-fg/[0.06] hover:text-fg",
              )}
            >
              <input type="radio" name={`visibility-${name}`} checked={selected} onChange={() => onChange(i === 1)} className="sr-only" />
              <Icon className="size-4" aria-hidden />
              {side.label}
            </label>
          );
        })}
      </div>
      <p className={cn("mt-2 flex items-start gap-1.5 text-xs", value ? "text-[#1f9d6b]" : "text-[#9a6a00] dark:text-[#f2b134]")} aria-live="polite">
        <span className={cn("mt-1 size-2 shrink-0 rounded-full", value ? "bg-[#1f9d6b]" : "bg-[#f2b134]")} aria-hidden />
        {current.note}
      </p>
    </fieldset>
  );
}
