"use client";

import { Download, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { lockScroll } from "@/lib/scroll-lock";
import { RESUME_HREF, type NavItem } from "@/lib/site";
import { cn } from "@/lib/utils";
import { CommandPaletteTrigger } from "@/components/features/command-palette/host";
import { ModeToggle } from "@/components/features/mode-toggle";
import { ScrollProgress } from "@/components/features/scroll-progress";
import { SoundToggle } from "@/components/features/sound";
import { ThemeToggle } from "./theme-toggle";

interface NavbarProps {
  ownerName: string;
  /** Only sections that have real content (see getNavigation). */
  main: NavItem[];
  more: NavItem[];
}

export function Navbar({ ownerName, main, more }: NavbarProps) {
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

  // Close the mobile menu on navigation. While open: lock scroll, close on Escape and when the
  // screen grows to the desktop layout (rotated tablet), where the menu button is gone.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const unlockScroll = lockScroll();
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onResize = () => desktop.matches && setOpen(false);
    desktop.addEventListener("change", onResize);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      unlockScroll();
      desktop.removeEventListener("change", onResize);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-50 transition-[background-color,border-color] duration-300",
          "border-b",
          // Blur is desktop-only: re-blurring the page on every frame makes phone scrolling stutter.
          open ? "border-line bg-bg" : scrolled ? "border-line bg-bg/95 lg:bg-bg/80 lg:backdrop-blur-md" : "border-transparent",
        )}
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-fg focus:px-4 focus:py-2 focus:text-bg"
        >
          Skip to content
        </a>
        <nav aria-label="Primary" className="container-page flex h-16 items-center justify-between gap-3 sm:gap-6">
          <Link href="/" className="group flex items-baseline gap-1" aria-label={`${firstName} — home`}>
            <span className="font-display text-xl font-bold tracking-tight">{firstName.toLowerCase()}</span>
            <span className="font-hand text-2xl leading-none text-accent transition-transform duration-300 group-hover:rotate-12">
              ✶
            </span>
          </Link>

          <ul className="hidden items-center gap-1 lg:flex">
            {main.map((item) => (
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
            {/* One control at every width: labels shrink to icons below xl, and phones use the one in the menu. */}
            <ModeToggle className="hidden sm:flex" labelClassName="max-xl:sr-only" />
            <a
              href={RESUME_HREF}
              download
              aria-label="Download resume (PDF)"
              className="inline-flex h-10 items-center gap-2 rounded-full border-2 border-fg bg-accent px-3 text-sm font-semibold text-on-accent transition-transform hover:-translate-y-0.5 sm:px-4"
            >
              <Download className="size-4" aria-hidden /> Resume
            </a>
            <CommandPaletteTrigger />
            <SoundToggle className="hidden sm:grid" />
            <ThemeToggle className="hidden sm:grid" />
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
      </header>

      {/* Outside the header on purpose: its backdrop blur would trap this fixed panel inside the 64px bar. */}
      {open && (
        <div id="mobile-menu" className="bg-dots fixed inset-0 z-[45] overflow-y-auto overscroll-contain bg-bg pt-16 lg:hidden">
          <div className="container-page flex flex-wrap items-center gap-3 pt-6">
            <ModeToggle className="sm:hidden" />
            <SoundToggle className="sm:hidden" />
            <ThemeToggle className="sm:hidden" />
          </div>
          <ul className="container-page flex flex-col gap-1 py-8">
            {[...main, ...more].map((item, i) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  // The ink transition (which prevents the default) closes the menu once the page is covered.
                  onClick={(e) => !e.defaultPrevented && setOpen(false)}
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
    </>
  );
}
