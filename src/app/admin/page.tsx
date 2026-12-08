import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/admin/login-form";
import { getCurrentAdmin } from "@/lib/auth/server";
import { safeAdminRedirect } from "@/lib/validations/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;

  if (await getCurrentAdmin()) redirect(safeAdminRedirect(nextPath));

  return (
    <main className="bg-dots dark:bg-blueprint relative grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      {/* Left: the "drawing board" — decorative sketch, hidden from assistive tech. */}
      <section className="relative hidden overflow-hidden border-r-2 border-fg/80 lg:flex lg:flex-col lg:justify-between lg:p-14">
        <Link href="/" className="font-mono text-xs uppercase tracking-[0.2em] text-muted hover:text-fg">
          ← back to the site
        </Link>
        <div aria-hidden className="relative">
          <p className="font-hand text-3xl text-accent-ink">staff only ✎</p>
          <p className="mt-2 font-display text-[clamp(3rem,6vw,6.5rem)] font-bold leading-[0.9] tracking-tight">
            The drawing
            <br />
            board.
          </p>
          <svg viewBox="0 0 420 200" className="mt-10 w-full max-w-md text-fg" fill="none">
            {/* Padlock sketched in two passes, drawn on with stroke-dashoffset. */}
            <g className="sketch-draw" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M60 92 Q58 50 100 46 Q140 44 140 92" />
              <path d="M40 92 Q100 88 162 93 Q166 140 160 182 Q100 186 42 181 Q36 136 40 92Z" />
              <path d="M101 122 q-10 0 -9 12 q2 9 9 9 q8 -1 8 -10 q0 -10 -8 -11Z M101 143 l0 18" />
            </g>
            <g className="sketch-draw sketch-draw-delay" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round">
              <path d="M200 120 Q260 60 330 100" />
              <path d="M318 84 l14 16 -20 6" />
            </g>
            <text x="230" y="150" className="fill-current font-hand" fontSize="26">
              your ideas live here
            </text>
          </svg>
        </div>
        <p className="font-mono text-xs text-muted">v1 · sketch → code</p>
      </section>

      {/* Right: the form. */}
      <section className="flex items-center justify-center px-5 py-16 sm:px-10">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-10 inline-block font-mono text-xs uppercase tracking-[0.2em] text-muted hover:text-fg lg:hidden">
            ← back to the site
          </Link>
          <div className="relative rounded-[28px] border-2 border-fg bg-surface p-7 shadow-[8px_8px_0_0_var(--fg)] sm:p-10">
            <span
              aria-hidden
              className="absolute -top-4 left-8 rotate-[-4deg] rounded-md border-2 border-fg bg-accent px-3 py-0.5 font-hand text-xl text-on-accent"
            >
              admin
            </span>
            <h1 className="text-3xl font-bold">Welcome back</h1>
            <p className="mt-2 text-sm text-muted">Sign in to manage the portfolio.</p>
            <LoginForm next={nextPath} />
          </div>
        </div>
      </section>
    </main>
  );
}
