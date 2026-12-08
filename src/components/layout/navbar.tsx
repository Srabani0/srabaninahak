"use client";

import { Download, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { mainNav, moreNav } from "@/lib/site";
import { cn } from "@/lib/utils";
import { CommandPaletteTrigger } from "@/components/features/command-palette/host";
import { ModeToggle } from "@/components/features/mode-toggle";
import { ScrollProgress } from "@/components/features/scroll-progress";
import { SoundToggle } from "@/components/features/sound";
import { ThemeToggle } from "./theme-toggle";

interface NavbarProps {
  ownerName: string;
  /** Uploaded resume PDF, or null → links to /resume. */
  resumeUrl: string | null;
}

export function Navbar({ ownerName, resumeUrl }: NavbarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const firstName = ownerName.split(" ")[0] ?? ownerName;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu on navigation; lock scroll + close on Escape while open.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300",
        scrolled ? "border-b border-line bg-bg/80 backdrop-blur-md" : "border-b border-transparent",
      )}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-fg focus:px-4 focus:py-2 focus:text-bg"
      >
        Skip to content
      </a>
      <nav aria-label="Primary" className="container-page flex h-16 items-center justify-between gap-6">
        <Link href="/" className="group flex items-baseline gap-1" aria-label={`${firstName} — home`}>
          <span className="font-display text-xl font-bold tracking-tight">{firstName.toLowerCase()}</span>
          <span className="font-hand text-2xl leading-none text-accent transition-transform duration-300 group-hover:rotate-12">
            ✶
          </span>
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {mainNav.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                  isActive(item.href) ? "text-fg" : "text-muted hover:text-fg",
                )}
              >
                {item.label}
                {isActive(item.href) && (
                  <svg
                    aria-hidden
                    viewBox="0 0 60 8"
                    preserveAspectRatio="none"
                    className="absolute inset-x-3 -bottom-0.5 h-2 w-[calc(100%-1.5rem)] text-accent"
                  >
                    <path d="M1 5 Q15 1 30 4 T59 3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                  </svg>
                )}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <ModeToggle compact className="hidden sm:flex xl:hidden" />
          <ModeToggle className="hidden xl:flex" />
          {/* Recruiter mode: the resume is one click away. */}
          <a
            href={resumeUrl ?? "/resume"}
            {...(resumeUrl ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="recruiter-only h-10 items-center gap-2 rounded-full border-2 border-fg bg-accent px-4 text-sm font-semibold text-on-accent shadow-ink-sm"
          >
            <Download className="size-4" aria-hidden /> Resume
          </a>
          <CommandPaletteTrigger />
          <SoundToggle className="hidden sm:grid" />
          <ThemeToggle />
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full border border-line lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </nav>

      <ScrollProgress />

      {open && (
        <div id="mobile-menu" className="bg-dots fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto bg-bg lg:hidden">
          <div className="container-page flex flex-wrap items-center gap-3 pt-6">
            <ModeToggle />
            <SoundToggle />
          </div>
          <ul className="container-page flex flex-col gap-1 py-8">
            {[...mainNav, ...moreNav].map((item, i) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="flex items-baseline gap-4 py-2 font-display text-3xl font-semibold"
                >
                  <span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span className={cn(isActive(item.href) && "text-accent-ink")}>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}
