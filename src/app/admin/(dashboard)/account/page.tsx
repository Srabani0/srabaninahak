import type { Metadata } from "next";

import { ChangeEmailForm, ChangePasswordForm } from "@/components/admin/account-forms";
import { requireAdmin } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const admin = await requireAdmin();
  return (
    <div className="max-w-3xl">
      <h1 className="text-4xl font-bold">Account</h1>
      <p className="mt-2 text-muted">Signed in as <span className="font-medium text-fg">{admin.email}</span>.</p>
      <div className="mt-10 grid gap-8">
        <ChangeEmailForm currentEmail={admin.email} />
        <ChangePasswordForm />
      </div>
    </div>
  );
}
