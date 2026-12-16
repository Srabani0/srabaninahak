"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { toast } from "sonner";

import { saveCreativeIntroAction } from "@/app/admin/(dashboard)/settings/actions";
import { Button } from "@/components/ui/button";
import { buildSchema, type FormValues } from "@/lib/admin/fields";
import { CREATIVE_SECTIONS } from "@/lib/admin/settings-config";

import { FormSections, flattenFormErrors } from "./fields/field-control";

const schema = buildSchema(CREATIVE_SECTIONS);

/** Tagline, text, topics and Instagram link above the pieces on /creative. */
export function CreativeIntroForm({ initial }: { initial: FormValues }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ resolver: zodResolver(schema) as unknown as Resolver<FormValues>, defaultValues: initial, mode: "onTouched" });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const result = await saveCreativeIntroAction(values);
      if (!result.ok) {
        for (const [path, message] of Object.entries(result.fieldErrors ?? {})) setError(path, { message });
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Saved");
      reset(values);
      router.refresh();
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormSections sections={CREATIVE_SECTIONS} control={control} errors={flattenFormErrors(errors)} ctx={{ richTextFolder: "site" }} />
      <div className="flex items-center justify-end gap-4">
        {isDirty && <span className="text-sm text-muted">Unsaved changes</span>}
        <Button type="submit" loading={pending}>
          {!pending && <Save aria-hidden />}
          Save intro
        </Button>
      </div>
    </form>
  );
}
