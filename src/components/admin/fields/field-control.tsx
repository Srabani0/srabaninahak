"use client";

import { RefreshCw } from "lucide-react";
import dynamic from "next/dynamic";
import { Controller, type Control, type FieldErrors } from "react-hook-form";

import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import type { Field, FileValue, FormValues, ImageValue, Option } from "@/lib/admin/fields";
import { cn, slugify } from "@/lib/utils";
import type { RichTextDoc } from "@/types/content";

import { FileField, ImageField } from "./asset-fields";
import { GroupInput, Repeater, RelationPicker, Select, Switch, TagsInput, textareaClass } from "./basic-fields";

const RichTextEditor = dynamic(() => import("./rich-text-editor").then((m) => m.RichTextEditor), {
  ssr: false,
  loading: () => <div className="h-[240px] animate-pulse rounded-2xl border-2 border-line bg-fg/[0.03]" aria-hidden />,
});

/** RHF's nested error tree → { "cover.alt": "…", "metrics.0.label": "…" }. */
export function flattenFormErrors(errors: FieldErrors | undefined, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  if (!errors) return out;
  for (const [key, value] of Object.entries(errors)) {
    if (!value || key === "ref" || key === "root") continue;
    const path = prefix ? `${prefix}.${key}` : key;
    const v = value as { message?: unknown; type?: unknown };
    if (typeof v.message === "string" && typeof v.type === "string") out[path] = v.message;
    if (typeof value === "object") Object.assign(out, flattenFormErrors(value as FieldErrors, path));
  }
  return out;
}

function subErrors(all: Record<string, string>, name: string): Record<string, string> {
  const prefix = `${name}.`;
  return Object.fromEntries(Object.entries(all).filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k.slice(prefix.length), v]));
}

const alwaysFull = new Set<Field["kind"]>(["richtext", "repeater", "group", "image", "file", "relation", "lines"]);

export function isFullWidth(f: Field): boolean {
  return Boolean(f.full) || alwaysFull.has(f.kind);
}

export interface FieldContext {
  relationOptions?: Record<string, Option[]>;
  /** Upload folder for inline rich-text images. */
  richTextFolder?: string;
  /** Current value of the slug's source field and a callback when the slug is edited by hand. */
  slugSource?: string;
  onSlugEdited?: (manual: boolean) => void;
}

export function FieldControl({
  field: f,
  control,
  errors,
  ctx = {},
}: {
  field: Field;
  control: Control<FormValues>;
  errors: Record<string, string>;
  ctx?: FieldContext;
}) {
  const fid = `f-${f.name}`;
  const err = errors[f.name];
  const describedBy = [err ? `${fid}-error` : null, f.help ? `${fid}-help` : null].filter(Boolean).join(" ") || undefined;
  const invalid = err ? true : undefined;
  const required = "required" in f && f.required;

  const labelled = (node: React.ReactNode, labelFor: string | undefined = fid) => (
    <div>
      <Label htmlFor={labelFor}>
        {f.label}
        {required && <span className="text-[#b3301a]"> *</span>}
      </Label>
      {node}
      {f.help && (
        <p id={`${fid}-help`} className="mt-1.5 text-xs text-muted">
          {f.help}
        </p>
      )}
      <FieldError id={`${fid}-error`} message={err} />
    </div>
  );

  return (
    <Controller
      control={control}
      name={f.name}
      render={({ field: { ref, value, onChange, onBlur, name } }) => {
        const base = { name, onBlur, ref };
        switch (f.kind) {
          case "text":
          case "url":
          case "email":
            return labelled(
              <Input
                {...base}
                id={fid}
                value={String(value ?? "")}
                onChange={onChange}
                type={f.kind === "text" ? "text" : f.kind}
                placeholder={"placeholder" in f ? f.placeholder : undefined}
                aria-invalid={invalid}
                aria-describedby={describedBy}
              />,
            );
          case "textarea":
            return labelled(
              <textarea {...base} id={fid} value={String(value ?? "")} onChange={onChange} rows={f.rows ?? 4} placeholder={f.placeholder} aria-invalid={invalid} aria-describedby={describedBy} className={textareaClass} />,
            );
          case "slug":
            return labelled(
              <div className="flex items-stretch">
                <span className="hidden items-center rounded-l-xl border-2 border-r-0 border-line bg-fg/[0.04] px-3 font-mono text-xs text-muted sm:flex">{f.prefix}</span>
                <Input
                  {...base}
                  id={fid}
                  value={String(value ?? "")}
                  onChange={(e) => {
                    ctx.onSlugEdited?.(true);
                    onChange(e.target.value.toLowerCase().replace(/\s+/g, "-"));
                  }}
                  aria-invalid={invalid}
                  aria-describedby={describedBy}
                  className="rounded-none font-mono text-sm sm:rounded-l-none"
                  spellCheck={false}
                />
                <button
                  type="button"
                  title="Regenerate from title"
                  aria-label="Regenerate slug from title"
                  onClick={() => {
                    ctx.onSlugEdited?.(false);
                    onChange(slugify(ctx.slugSource ?? ""));
                  }}
                  className="grid w-12 shrink-0 place-items-center rounded-r-xl border-2 border-l-0 border-line hover:bg-fg/[0.05]"
                >
                  <RefreshCw className="size-4" aria-hidden />
                </button>
              </div>,
            );
          case "date":
            return labelled(<Input {...base} id={fid} type="date" value={String(value ?? "")} onChange={onChange} aria-invalid={invalid} aria-describedby={describedBy} />);
          case "number":
            return labelled(
              <Input
                {...base}
                id={fid}
                type="number"
                inputMode="numeric"
                min={f.min}
                max={f.max}
                value={String(value ?? "")}
                onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
                aria-invalid={invalid}
                aria-describedby={describedBy}
              />,
            );
          case "select":
            return labelled(
              <Select name={name} onBlur={onBlur} id={fid} value={String(value ?? "")} onChange={onChange} aria-invalid={invalid} aria-describedby={describedBy}>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>,
            );
          case "boolean":
            return (
              <div className="sm:pt-7">
                <Switch id={fid} checked={Boolean(value)} onChange={onChange} label={f.label} description={f.description} />
              </div>
            );
          case "color":
            return labelled(
              <div className="flex items-center gap-3">
                <input type="color" value={String(value)} onChange={(e) => onChange(e.target.value.toUpperCase())} aria-label={`${f.label} picker`} className="h-12 w-16 cursor-pointer rounded-xl border-2 border-line bg-surface p-1" />
                <Input {...base} id={fid} value={String(value ?? "")} onChange={onChange} className="max-w-[10rem] font-mono uppercase" aria-invalid={invalid} aria-describedby={describedBy} />
                <span aria-hidden className="h-12 flex-1 rounded-xl border-2 border-fg" style={{ background: /^#[0-9a-f]{6}$/i.test(String(value)) ? String(value) : "transparent" }} />
              </div>,
            );
          case "tags":
            return labelled(<TagsInput id={fid} value={(value as string[]) ?? []} onChange={onChange} placeholder={f.placeholder} invalid={Boolean(err)} />);
          case "lines":
            return labelled(
              <textarea
                id={fid}
                rows={f.rows ?? 4}
                defaultValue={((value as string[]) ?? []).join("\n")}
                onChange={(e) =>
                  onChange(
                    e.target.value
                      .split("\n")
                      .map((l) => l.trim())
                      .filter(Boolean),
                  )
                }
                onBlur={onBlur}
                placeholder={f.placeholder}
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={textareaClass}
              />,
            );
          case "richtext":
            return labelled(
              <RichTextEditor
                id={fid}
                value={(value as RichTextDoc | null) ?? null}
                onChange={onChange}
                placeholder={f.placeholder}
                invalid={Boolean(err)}
                describedBy={describedBy}
                folder={ctx.richTextFolder}
              />,
            );
          case "image":
            return (
              <ImageField
                id={fid}
                label={f.label}
                help={f.help}
                folder={f.folder}
                withAlt={Boolean(f.columns.alt)}
                value={value as ImageValue}
                onChange={onChange}
                errors={{ url: errors[`${f.name}.url`] ?? err, alt: errors[`${f.name}.alt`] }}
              />
            );
          case "file":
            return (
              <FileField id={fid} label={f.label} help={f.help} folder={f.folder} accept={f.accept} value={value as FileValue} onChange={onChange} error={errors[`${f.name}.url`] ?? err} />
            );
          case "repeater":
            return labelled(
              <Repeater id={fid} itemLabel={f.itemLabel} fields={f.fields} max={f.max} value={(value as Record<string, unknown>[]) ?? []} onChange={onChange} errors={subErrors(errors, f.name)} />,
              undefined,
            );
          case "group":
            return labelled(<GroupInput id={fid} fields={f.fields} value={(value as Record<string, unknown>) ?? {}} onChange={onChange} errors={subErrors(errors, f.name)} />, undefined);
          case "relation":
            return labelled(<RelationPicker id={fid} options={ctx.relationOptions?.[f.name] ?? []} value={(value as string[]) ?? []} onChange={onChange} />);
        }
      }}
    />
  );
}

/** Renders a titled card per section with a two-column field grid. */
export function FormSections({
  sections,
  control,
  errors,
  ctx,
}: {
  sections: { title: string; description?: string; fields: Field[] }[];
  control: Control<FormValues>;
  errors: Record<string, string>;
  ctx?: FieldContext;
}) {
  return (
    <>
      {sections.map((section) => (
        <section key={section.title} aria-labelledby={`sec-${slugify(section.title)}`} className="rounded-3xl border-2 border-fg bg-surface p-6 shadow-[5px_5px_0_0_var(--fg)] sm:p-8">
          <h2 id={`sec-${slugify(section.title)}`} className="text-xl font-bold">
            {section.title}
          </h2>
          {section.description && <p className="mt-1 text-sm text-muted">{section.description}</p>}
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {section.fields.map((f) => (
              <div key={f.name} className={cn(isFullWidth(f) && "sm:col-span-2")}>
                <FieldControl field={f} control={control} errors={errors} ctx={ctx} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
