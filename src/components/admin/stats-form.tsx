"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, ExternalLink, Plus, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { saveStatsAction } from "@/app/admin/(dashboard)/stats/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { statsGridClass } from "@/lib/stats";
import { cn, formatDate } from "@/lib/utils";
import { MAX_STATS, statsSchema, type StatsInput, type StatsValues } from "@/lib/validations/stats";
import { statDecimals } from "@/types/content";

type Row = { label: string; value: number | string; text: string; prefix: string; suffix: string };

const EXAMPLES: Row[] = [
  { label: "Projects shipped", value: 12, text: "", prefix: "", suffix: "+" },
  { label: "Events organised", value: 3, text: "", prefix: "", suffix: "" },
  { label: "Team members led", value: 3, text: "", prefix: "", suffix: "" },
  { label: "Cups of chai per bug", value: 2, text: "", prefix: "", suffix: "" },
];

const fmt = (value: unknown) => {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return "–";
  const d = statDecimals(n);
  return new Intl.NumberFormat("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
};

export function StatsForm({ initial, updatedAt }: { initial: Row[]; updatedAt: string | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [savedAt, setSavedAt] = useState(updatedAt);
  const formRef = useRef<HTMLFormElement>(null);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<StatsInput, unknown, StatsValues>({
    resolver: zodResolver(statsSchema),
    defaultValues: { stats: initial },
    mode: "onTouched",
  });
  const { fields, append, remove, move } = useFieldArray({ control, name: "stats" });
  const live = useWatch({ control, name: "stats" }) ?? [];

  useEffect(() => {
    if (!isDirty) return;
    const guard = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [isDirty]);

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
        const result = await saveStatsAction(values);
        if (!result.ok) {
          for (const [path, message] of Object.entries(result.fieldErrors ?? {})) setError(path as `stats.${number}.label`, { message });
          toast.error(result.error);
          return;
        }
        toast.success(result.message ?? "Saved");
        reset(values);
        setSavedAt(new Date().toISOString());
        router.refresh();
      }),
    () => toast.error("Please fix the highlighted fields before saving"),
  );

  const rowErrors = errors.stats;

  return (
    <div className="max-w-6xl">
      <p className="font-hand text-2xl text-accent-ink">by the numbers</p>
      <h1 className="text-3xl font-bold sm:text-4xl">Home stats</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        The row of counters just below the hero on your home page. Numbers count up when visitors scroll to them. Reorder them with the
        arrows; remove every stat to hide the section.
      </p>

      {/* Live preview — same layout as the home page */}
      <section aria-label="Preview" className="mt-8 overflow-hidden rounded-3xl border-2 border-fg bg-bg">
        <p className="border-b border-line px-5 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Live preview</p>
        {live.length ? (
          <dl className={cn("grid divide-line py-6", statsGridClass(live.length))}>
            {live.map((s, i) => (
              <div key={i} className="min-w-0 px-5 py-3 lg:px-7">
                <dt className="truncate font-mono text-[11px] uppercase tracking-[0.16em] text-muted">{s?.label || "Label"}</dt>
                <dd className="mt-2 truncate font-display text-4xl font-bold sm:text-5xl">
                  {s?.text?.trim() || `${s?.prefix ?? ""}${fmt(s?.value)}${s?.suffix ?? ""}`}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-muted">No stats — the section is hidden on the home page.</p>
        )}
      </section>

      <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_260px]">
        <div className="min-w-0 space-y-4">
          {fields.length === 0 && (
            <div className="rounded-3xl border-2 border-dashed border-line p-8 text-center">
              <p className="text-sm text-muted">No stats yet.</p>
              <Button type="button" variant="outline" className="mt-4" onClick={() => EXAMPLES.forEach((e) => append(e))}>
                Start with examples
              </Button>
            </div>
          )}

          <ol className="space-y-4">
            {fields.map((f, i) => {
              const err = rowErrors?.[i];
              const id = (name: string) => `stat-${f.id}-${name}`;
              return (
                <li key={f.id} className="rounded-3xl border-2 border-fg bg-surface p-5 shadow-ink-sm">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted">Stat {i + 1}</span>
                    <div className="flex gap-1">
                      <Button type="button" variant="ghost" size="sm" aria-label={`Move stat ${i + 1} up`} disabled={i === 0} onClick={() => move(i, i - 1)}>
                        <ArrowUp aria-hidden />
                      </Button>
                      <Button type="button" variant="ghost" size="sm" aria-label={`Move stat ${i + 1} down`} disabled={i === fields.length - 1} onClick={() => move(i, i + 1)}>
                        <ArrowDown aria-hidden />
                      </Button>
                      <Button type="button" variant="ghost" size="sm" aria-label={`Remove stat ${i + 1}`} onClick={() => remove(i)} className="text-[#b3301a] hover:bg-[#d93a1f]/10">
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-[1fr_auto_8rem_auto]">
                    <div>
                      <Label htmlFor={id("label")}>Label</Label>
                      <Input id={id("label")} placeholder="Projects shipped" aria-invalid={err?.label ? true : undefined} aria-describedby={id("label-error")} {...register(`stats.${i}.label`)} />
                      <FieldError id={id("label-error")} message={err?.label?.message} />
                    </div>
                    <div className="w-20">
                      <Label htmlFor={id("prefix")}>Prefix</Label>
                      <Input id={id("prefix")} placeholder="₹" aria-invalid={err?.prefix ? true : undefined} {...register(`stats.${i}.prefix`)} />
                      <FieldError id={id("prefix-error")} message={err?.prefix?.message} />
                    </div>
                    <div>
                      <Label htmlFor={id("value")}>Number</Label>
                      <Input
                        id={id("value")}
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min={0}
                        aria-invalid={err?.value ? true : undefined}
                        aria-describedby={id("value-error")}
                        {...register(`stats.${i}.value`)}
                      />
                      <FieldError id={id("value-error")} message={err?.value?.message} />
                    </div>
                    <div className="w-20">
                      <Label htmlFor={id("suffix")}>Suffix</Label>
                      <Input id={id("suffix")} placeholder="+" aria-invalid={err?.suffix ? true : undefined} {...register(`stats.${i}.suffix`)} />
                      <FieldError id={id("suffix-error")} message={err?.suffix?.message} />
                    </div>
                    <div className="sm:col-span-4">
                      <Label htmlFor={id("text")}>
                        Text instead of the number <span className="font-normal text-muted">(optional)</span>
                      </Label>
                      <Input id={id("text")} placeholder="Winner" aria-invalid={err?.text ? true : undefined} aria-describedby={id("text-error")} {...register(`stats.${i}.text`)} />
                      <FieldError id={id("text-error")} message={err?.text?.message} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          {fields.length > 0 && (
            <Button type="button" variant="outline" disabled={fields.length >= MAX_STATS} onClick={() => append({ label: "", value: 0, text: "", prefix: "", suffix: "" })}>
              <Plus aria-hidden />
              {fields.length >= MAX_STATS ? `Maximum ${MAX_STATS} stats` : "Add a stat"}
            </Button>
          )}
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-fg bg-surface p-3 lg:static lg:rounded-2xl lg:border-2 lg:p-4">
            <Button type="submit" loading={pending} disabled={!isDirty} className="w-full">
              {!pending && <Save aria-hidden />}
              Save stats
            </Button>
            <p className="mt-2 text-center font-mono text-[11px] text-muted" aria-live="polite">
              {isDirty ? "Unsaved changes" : savedAt ? `Saved ${formatDate(savedAt)}` : "Not saved yet"}
            </p>
            <a href="/" target="_blank" rel="noopener" className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted hover:text-fg">
              View home page <ExternalLink className="size-3" aria-hidden />
            </a>
          </div>
          <div className="mt-4 hidden rounded-2xl border-2 border-line p-4 text-xs text-muted lg:block">
            <p className="font-semibold text-fg">Tips</p>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>4 stats fill one row on desktop.</li>
              <li>Use the suffix for “+”, “%”, “k” or “×”.</li>
              <li>For things you can’t count, fill in the text: “Winner”, “State level”.</li>
              <li>Decimals work too — e.g. 4.8 with suffix “/5”.</li>
            </ul>
          </div>
        </aside>
      </form>
      <div className="h-24 lg:hidden" aria-hidden />
    </div>
  );
}
