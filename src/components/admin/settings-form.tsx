"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { toast } from "sonner";

import { saveSettingsAction } from "@/app/admin/(dashboard)/settings/actions";
import { Button } from "@/components/ui/button";
import { buildSchema, type FormValues } from "@/lib/admin/fields";
import { SETTINGS_SECTIONS } from "@/lib/admin/settings-config";
import { formatDate, slugify } from "@/lib/utils";

import { FormSections, flattenFormErrors } from "./fields/field-control";

const schema = buildSchema(SETTINGS_SECTIONS);

export function SettingsForm({ initial, updatedAt }: { initial: FormValues; updatedAt: string | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ resolver: zodResolver(schema) as unknown as Resolver<FormValues>, defaultValues: initial, mode: "onTouched" });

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
        const result = await saveSettingsAction(values);
        if (!result.ok) {
          for (const [path, message] of Object.entries(result.fieldErrors ?? {})) setError(path, { message });
          toast.error(result.error);
          return;
        }
        toast.success(result.message ?? "Saved");
        reset(values);
        router.refresh();
      }),
    (errs) => {
      const n = Object.keys(flattenFormErrors(errs)).length;
      toast.error(`Please fix ${n} field${n === 1 ? "" : "s"} before saving`);
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid='true']")?.scrollIntoView({ behavior: "smooth", block: "center" }));
    },
  );

  return (
    <div className="max-w-6xl">
      <p className="font-hand text-2xl text-accent-ink">the control room</p>
      <h1 className="text-3xl font-bold sm:text-4xl">Site settings</h1>
      <p className="mt-1 text-sm text-muted">Hero, bio, contact details, résumé, accent colour and SEO — everything that isn&apos;t a list of items.</p>

      <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_220px]">
        <div className="min-w-0 space-y-8">
          <FormSections sections={SETTINGS_SECTIONS} control={control} errors={flattenFormErrors(errors)} ctx={{ richTextFolder: "site" }} />
        </div>
        <aside className="order-first lg:order-none lg:sticky lg:top-6 lg:self-start">
          <nav aria-label="Settings sections" className="hidden rounded-2xl border-2 border-line p-4 lg:block">
            <ul className="space-y-1 text-sm">
              {SETTINGS_SECTIONS.map((s) => (
                <li key={s.id}>
                  <a href={`#sec-${slugify(s.title)}`} className="block rounded-lg px-2 py-1.5 text-muted hover:bg-fg/[0.05] hover:text-fg">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-fg bg-surface p-3 lg:static lg:mt-4 lg:rounded-2xl lg:border-2 lg:p-4">
            <Button type="submit" loading={pending} className="w-full">
              {!pending && <Save aria-hidden />}
              Save settings
            </Button>
            <p className="mt-2 text-center font-mono text-[11px] text-muted">
              {isDirty ? "Unsaved changes" : updatedAt ? `Saved ${formatDate(updatedAt)}` : "Not saved yet"}
            </p>
          </div>
        </aside>
      </form>
      <div className="h-24 lg:hidden" aria-hidden />
    </div>
  );
}
