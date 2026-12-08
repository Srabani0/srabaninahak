import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .max(320)
  .pipe(z.email("Enter a valid email address"));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required").max(200),
  remember: z.boolean(),
  next: z.string().max(512).optional(),
});
export type LoginInput = z.input<typeof loginSchema>;

export const newPasswordRules = z
  .string()
  .min(12, "Use at least 12 characters")
  .max(128, "Use at most 128 characters")
  .regex(/[a-zA-Z]/, "Include at least one letter")
  .regex(/[0-9]/, "Include at least one number");

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required").max(200),
    newPassword: newPasswordRules,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ["newPassword"],
    message: "New password must be different from the current one",
  });
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;

export const changeEmailSchema = z.object({
  newEmail: email,
  currentPassword: z.string().min(1, "Current password is required").max(200),
});
export type ChangeEmailInput = z.input<typeof changeEmailSchema>;

/** Only allow redirects back into the admin area (prevents open redirects). */
export function safeAdminRedirect(next: string | undefined | null): string {
  if (!next || !next.startsWith("/admin/") || next.startsWith("//") || next.includes("\\")) {
    return "/admin/dashboard";
  }
  return next;
}
