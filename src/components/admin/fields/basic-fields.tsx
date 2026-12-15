"use client";

import { ArrowDown, ArrowUp, Check, ChevronDown, Plus, Search, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { emptyRepeaterItem, type ImageValue, type Option, type SubField } from "@/lib/admin/fields";
import { cn } from "@/lib/utils";

import { ImageField } from "./asset-fields";

export const textareaClass =
  "w-full rounded-xl border-2 border-line bg-surface px-4 py-3 text-[15px] leading-relaxed text-fg outline-none transition-[border-color,box-shadow] placeholder:text-muted/70 hover:border-fg/40 focus-visible:border-fg focus-visible:shadow-[3px_3px_0_0_var(--accent)] aria-[invalid=true]:border-[#d93a1f]";

const selectClass =
  "h-12 w-full appearance-none rounded-xl border-2 border-line bg-surface px-4 pr-10 text-[15px] text-fg outline-none transition-[border-color,box-shadow] hover:border-fg/40 focus-visible:border-fg focus-visible:shadow-[3px_3px_0_0_var(--accent)]";

/** Native select (best for accessibility and mobile) with a custom chevron. */
export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select className={cn(selectClass, className)} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
    </div>
  );
}

/* ───────────────────────── Switch ───────────────────────── */

export function Switch({
  id,
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-7 w-12 shrink-0 rounded-full border-2 border-fg transition-colors disabled:opacity-50",
          checked ? "bg-accent" : "bg-fg/[0.08]",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "absolute top-1/2 size-5 -translate-y-1/2 rounded-full border-2 border-fg bg-surface transition-[left] duration-200",
            checked ? "left-[calc(100%-1.375rem)]" : "left-0.5",
          )}
        />
        <span className="sr-only">{label}</span>
      </button>
      <label htmlFor={id} className="cursor-pointer select-none">
        <span className="block text-sm font-semibold">{label}</span>
        {description && <span className="block text-xs text-muted">{description}</span>}
      </label>
    </div>
  );
}

/* ───────────────────────── Tags ───────────────────────── */

export function TagsInput({
  id,
  value,
  onChange,
  placeholder,
  invalid,
}: {
  id: string;
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  invalid?: boolean;
}) {
  const [draft, setDraft] = useState("");

  const commit = (raw: string) => {
    const parts = raw
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...value];
    for (const p of parts) if (!next.some((v) => v.toLowerCase() === p.toLowerCase())) next.push(p);
    onChange(next);
    setDraft("");
  };

  return (
    <div
      className={cn(
        "flex min-h-12 flex-wrap items-center gap-2 rounded-xl border-2 bg-surface px-3 py-2 transition-[border-color,box-shadow] focus-within:border-fg focus-within:shadow-[3px_3px_0_0_var(--accent)]",
        invalid ? "border-[#d93a1f]" : "border-line hover:border-fg/40",
      )}
    >
      <ul className="contents">
        {value.map((tag, i) => (
          <li key={`${tag}-${i}`} className="inline-flex items-center gap-1 rounded-full border border-fg/30 bg-fg/[0.05] py-0.5 pl-3 pr-1 font-mono text-xs">
            {tag}
            <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`Remove ${tag}`} className="grid size-5 place-items-center rounded-full hover:bg-fg hover:text-bg">
              <X className="size-3" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <input
        id={id}
        value={draft}
        onChange={(e) => {
          if (e.target.value.endsWith(",")) commit(e.target.value);
          else setDraft(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit(draft);
          } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => commit(draft)}
        placeholder={value.length ? "" : (placeholder ?? "Type and press Enter…")}
        className="min-w-[10ch] flex-1 bg-transparent py-1 text-[15px] outline-none placeholder:text-muted/70"
      />
    </div>
  );
}

/* ───────────────────────── Sub-field (inside repeaters & groups) ───────────────────────── */

export function SubFieldInput({
  field,
  id,
  value,
  onChange,
  error,
  errors,
}: {
  field: SubField;
  id: string;
  value: unknown;
  onChange: (v: unknown) => void;
  error?: string;
  /** Nested errors, for image sub-fields (url / alt). */
  errors?: { url?: string; alt?: string };
}) {
  const describedBy = error ? `${id}-error` : undefined;
  let control: React.ReactNode;
  switch (field.kind) {
    case "boolean":
      return <Switch id={id} checked={Boolean(value)} onChange={onChange} label={field.label} />;
    case "image":
      return (
        <ImageField id={id} label={field.label} help={field.help} folder={field.folder} withAlt value={(value as ImageValue | undefined) ?? { url: "", publicId: null, alt: "" }} onChange={onChange} errors={errors} />
      );
    case "textarea":
      control = (
        <textarea id={id} rows={2} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className={textareaClass} />
      );
      break;
    case "number":
      control = (
        <Input id={id} type="number" inputMode="decimal" value={String(value ?? 0)} onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className="h-11" />
      );
      break;
    case "select":
      control = (
        <Select id={id} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className="h-11">
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      );
      break;
    case "tags":
      control = <TagsInput id={id} value={(value as string[]) ?? []} onChange={onChange} placeholder={field.placeholder} invalid={Boolean(error)} />;
      break;
    default:
      control = (
        <Input id={id} type={field.kind === "url" ? "url" : "text"} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} placeholder={"placeholder" in field ? field.placeholder : undefined} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className="h-11" />
      );
  }
  return (
    <div>
      <Label htmlFor={id} className="text-xs">
        {field.label}
        {"required" in field && field.required && <span className="text-[#b3301a]"> *</span>}
      </Label>
      {control}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

const wide = (f: SubField) => f.kind === "textarea" || f.kind === "tags" || f.kind === "image";

const imageErrors = (errors: Record<string, string> | undefined, path: string) => ({ url: errors?.[`${path}.url`], alt: errors?.[`${path}.alt`] });

/* ───────────────────────── Repeater ───────────────────────── */

export function Repeater({
  id,
  itemLabel,
  fields,
  value,
  onChange,
  errors,
  max = 50,
}: {
  id: string;
  itemLabel: string;
  fields: SubField[];
  value: Record<string, unknown>[];
  onChange: (v: Record<string, unknown>[]) => void;
  errors?: Record<string, string>;
  max?: number;
}) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {value.length === 0 && <p className="rounded-xl border-2 border-dashed border-line px-4 py-5 text-center text-sm text-muted">No {itemLabel.toLowerCase()}s yet.</p>}
      <ol className="space-y-3">
        {value.map((item, i) => (
          <li key={i} className="rounded-2xl border-2 border-line bg-bg/40 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="font-mono text-xs uppercase tracking-widest text-muted">
                {itemLabel} {i + 1}
              </span>
              <div className="flex gap-1">
                <Button type="button" variant="ghost" size="icon" className="size-8" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move ${itemLabel} ${i + 1} up`}>
                  <ArrowUp aria-hidden />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="size-8" onClick={() => move(i, i + 1)} disabled={i === value.length - 1} aria-label={`Move ${itemLabel} ${i + 1} down`}>
                  <ArrowDown aria-hidden />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="size-8 hover:text-[#b3301a]" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`Remove ${itemLabel} ${i + 1}`}>
                  <Trash2 aria-hidden />
                </Button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.name} className={cn(wide(f) && "sm:col-span-2", f.kind === "boolean" && "self-end pb-2")}>
                  <SubFieldInput
                    field={f}
                    id={`${id}-${i}-${f.name}`}
                    value={item[f.name]}
                    onChange={(v) => onChange(value.map((it, j) => (j === i ? { ...it, [f.name]: v } : it)))}
                    error={errors?.[`${i}.${f.name}`]}
                    errors={imageErrors(errors, `${i}.${f.name}`)}
                  />
                </div>
              ))}
            </div>
          </li>
        ))}
      </ol>
      {value.length < max && (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, emptyRepeaterItem(fields)])}>
          <Plus aria-hidden />
          Add {itemLabel.toLowerCase()}
        </Button>
      )}
    </div>
  );
}

/* ───────────────────────── Group (object with sub-fields) ───────────────────────── */

export function GroupInput({
  id,
  fields,
  value,
  onChange,
  errors,
}: {
  id: string;
  fields: SubField[];
  value: Record<string, unknown>;
  onChange: (v: Record<string, unknown>) => void;
  errors?: Record<string, string>;
}) {
  return (
    <div className="grid gap-4 rounded-2xl border-2 border-line p-4 sm:grid-cols-2">
      {fields.map((f) => (
        <div key={f.name} className={cn(wide(f) && "sm:col-span-2")}>
          <SubFieldInput field={f} id={`${id}-${f.name}`} value={value[f.name]} onChange={(v) => onChange({ ...value, [f.name]: v })} error={errors?.[f.name]} errors={imageErrors(errors, f.name)} />
        </div>
      ))}
    </div>
  );
}

/* ───────────────────────── Relation picker ───────────────────────── */

export function RelationPicker({
  id,
  options,
  value,
  onChange,
}: {
  id: string;
  options: Option[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const selected = new Set(value);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, query]);

  if (options.length === 0) return <p className="text-sm text-muted">Nothing to link yet.</p>;

  return (
    <div className="rounded-2xl border-2 border-line">
      <div className="flex items-center gap-2 border-b border-line px-3">
        <Search className="size-4 text-muted" aria-hidden />
        <input id={id} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter…" className="h-11 flex-1 bg-transparent text-sm outline-none" />
        <span className="font-mono text-xs text-muted">{value.length} selected</span>
      </div>
      <ul className="flex max-h-64 flex-wrap gap-2 overflow-y-auto p-3" role="group" aria-label="Options">
        {filtered.map((o) => {
          const on = selected.has(o.value);
          return (
            <li key={o.value}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-sm transition-colors",
                  on ? "border-fg bg-fg text-bg" : "border-line hover:border-fg/50",
                )}
              >
                {on && <Check className="size-3.5" aria-hidden />}
                {o.label}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
