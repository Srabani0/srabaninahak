import { count, eq } from "drizzle-orm";
import { LogOut } from "lucide-react";
import Link from "next/link";
import { Toaster } from "sonner";

import { logoutAction } from "@/app/admin/actions";
import { ConfirmProvider } from "@/components/admin/confirm";
import { AdminSidebarNav } from "@/components/admin/sidebar";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { db } from "@/db/client";
import { messages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/server";

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const [admin, [unread]] = await Promise.all([
    requireAdmin(),
    db.select({ n: count() }).from(messages).where(eq(messages.status, "new")),
  ]);

  return (
    <ConfirmProvider>
      <div className="min-h-dvh md:grid md:grid-cols-[250px_1fr]">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-fg focus:px-4 focus:py-2 focus:text-bg">
          Skip to content
        </a>
        <aside className="border-b-2 border-fg/80 bg-surface p-4 md:sticky md:top-0 md:h-dvh md:overflow-y-auto md:border-b-0 md:border-r-2 md:p-5">
          <div className="flex items-center justify-between gap-3 md:mb-8">
            <Link href="/admin/dashboard" className="flex items-baseline gap-1.5">
              <span className="font-display text-lg font-bold">studio</span>
              <span className="font-hand text-xl text-accent-ink">admin</span>
            </Link>
            <div className="flex items-center gap-2 md:hidden">
              <ThemeToggle />
            </div>
          </div>
          <div className="mt-3 md:mt-0">
            <AdminSidebarNav unread={unread?.n ?? 0} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-col">
          <header className="flex items-center justify-end gap-3 border-b border-line px-5 py-3 md:px-10">
            <span className="hidden truncate font-mono text-xs text-muted sm:inline" title={admin.email}>
              {admin.email}
            </span>
            <div className="hidden md:block">
              <ThemeToggle />
            </div>
            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                <LogOut aria-hidden />
                Log out
              </Button>
            </form>
          </header>
          <main id="main" tabIndex={-1} className="flex-1 px-5 py-8 outline-none md:px-10 md:py-10">
            {children}
          </main>
        </div>
        <Toaster position="bottom-right" richColors closeButton />
      </div>
    </ConfirmProvider>
  );
}
