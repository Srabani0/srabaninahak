"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm, type FieldValues, type Path, type UseFormSetError } from "react-hook-form";
import { toast } from "sonner";

import {
  changeEmailAction,
  changePasswordAction,
  type AccountActionResult,
} from "@/app/admin/(dashboard)/account/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import {
  changeEmailSchema,
  changePasswordSchema,
  type ChangeEmailInput,
  type ChangePasswordInput,
} from "@/lib/validations/auth";

function Card({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border-2 border-fg bg-surface p-6 shadow-[5px_5px_0_0_var(--fg)] sm:p-8">
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="mt-1 text-sm text-muted">{description}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** Shows server result: toast on success, inline field error (or toast) on failure. */
function handleResult<T extends FieldValues>(result: AccountActionResult, setError: UseFormSetError<T>, onSuccess: () => void) {
  if (result.ok) {
    toast.success(result.message);
    onSuccess();
  } else if (result.field) {
    setError(result.field as Path<T>, { message: result.error }, { shouldFocus: true });
  } else {
    toast.error(result.error);
  }
}

export function ChangeEmailForm({ currentEmail }: { currentEmail: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { register, handleSubmit, setError, reset, formState: { errors } } = useForm<ChangeEmailInput>({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: { newEmail: "", currentPassword: "" },
  });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const result = await changeEmailAction(values);
      handleResult(result, setError, () => {
        reset();
        router.refresh();
      });
    }),
  );

  return (
    <Card title="Change email" description={`Currently ${currentEmail}. You'll use the new email to sign in.`}>
      <form onSubmit={onSubmit} noValidate className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="newEmail">New email</Label>
          <Input id="newEmail" type="email" autoComplete="email" aria-invalid={errors.newEmail ? true : undefined} aria-describedby="newEmail-error" {...register("newEmail")} />
          <FieldError id="newEmail-error" message={errors.newEmail?.message} />
        </div>
        <div>
          <Label htmlFor="emailCurrentPassword">Current password</Label>
          <PasswordInput id="emailCurrentPassword" autoComplete="current-password" aria-invalid={errors.currentPassword ? true : undefined} aria-describedby="emailCurrentPassword-error" {...register("currentPassword")} />
          <FieldError id="emailCurrentPassword-error" message={errors.currentPassword?.message} />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" loading={pending}>Update email</Button>
        </div>
      </form>
    </Card>
  );
}

export function ChangePasswordForm() {
  const [pending, startTransition] = useTransition();
  const { register, handleSubmit, setError, reset, formState: { errors } } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const result = await changePasswordAction(values);
      handleResult(result, setError, () => reset());
    }),
  );

  return (
    <Card title="Change password" description="At least 12 characters, with a letter and a number. Other sessions will be signed out.">
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <div>
          <Label htmlFor="currentPassword">Current password</Label>
          <PasswordInput id="currentPassword" autoComplete="current-password" aria-invalid={errors.currentPassword ? true : undefined} aria-describedby="currentPassword-error" {...register("currentPassword")} />
          <FieldError id="currentPassword-error" message={errors.currentPassword?.message} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="newPassword">New password</Label>
            <PasswordInput id="newPassword" autoComplete="new-password" aria-invalid={errors.newPassword ? true : undefined} aria-describedby="newPassword-error" {...register("newPassword")} />
            <FieldError id="newPassword-error" message={errors.newPassword?.message} />
          </div>
          <div>
            <Label htmlFor="confirmPassword">Confirm new password</Label>
            <PasswordInput id="confirmPassword" autoComplete="new-password" aria-invalid={errors.confirmPassword ? true : undefined} aria-describedby="confirmPassword-error" {...register("confirmPassword")} />
            <FieldError id="confirmPassword-error" message={errors.confirmPassword?.message} />
          </div>
        </div>
        <div>
          <Button type="submit" loading={pending}>Update password</Button>
        </div>
      </form>
    </Card>
  );
}
