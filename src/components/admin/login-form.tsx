"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useSyncExternalStore, useTransition } from "react";
import { useForm } from "react-hook-form";

import { loginAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { cn } from "@/lib/utils";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";

const noopSubscribe = () => () => {};

export function LoginForm({ next }: { next?: string }) {
  // Keep submit disabled until hydrated so a pre-hydration click can never do a native GET submit
  // (which would put the password in the URL).
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: false, next },
  });

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    startTransition(async () => {
      // On success the action redirects (the promise never resolves with a value).
      const result = await loginAction(values);
      if (result?.error) {
        setServerError(result.error);
        setShakeKey((k) => k + 1);
      }
    });
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="mt-8 space-y-5" aria-describedby={serverError ? "login-error" : undefined}>
      {serverError && (
        <div
          key={shakeKey}
          id="login-error"
          role="alert"
          className="animate-[shake_0.4s_ease] rounded-xl border-2 border-[#d93a1f] bg-[#d93a1f]/[0.07] px-4 py-3 text-sm font-medium text-[#b3301a] dark:text-[#ff8a73]"
        >
          {serverError}
        </div>
      )}

      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          spellCheck={false}
          autoFocus
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
        <FieldError id="email-error" message={errors.email?.message} />
      </div>

      <div>
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={errors.password ? "password-error" : undefined}
          {...register("password")}
        />
        <FieldError id="password-error" message={errors.password?.message} />
      </div>

      <label htmlFor="remember" className="flex w-fit cursor-pointer items-center gap-3 text-sm">
        <input
          id="remember"
          type="checkbox"
          className={cn(
            "peer size-5 cursor-pointer appearance-none rounded-md border-2 border-fg bg-surface transition-colors",
            "checked:bg-accent checked:bg-[url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path d='M3 8.5l3 3 7-7' fill='none' stroke='%231a1a1a' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/></svg>\")] checked:bg-center checked:bg-no-repeat",
          )}
          {...register("remember")}
        />
        Remember me for 7 days
      </label>

      <input type="hidden" {...register("next")} />

      <Button type="submit" size="lg" className="w-full" loading={pending} disabled={!hydrated}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
