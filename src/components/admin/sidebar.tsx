"use client";

import {
  Award,
  BookOpen,
  ChartColumn,
  Briefcase,
  ExternalLink,
  FileBadge,
  FolderKanban,
  ImageUp,
  Inbox,
  LayoutDashboard,
  Library,
  Menu,
  MessageSquareQuote,
  Palette,
  Rocket,
  Settings,
  Sparkles,
  UserCog,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

/** Admin navigation, grouped. */
export const adminNav = [
  {
    group: "Overview",
    items: [
      { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/messages", label: "Messages", icon: Inbox, badge: "unread" as const },
    ],
  },
  {
    group: "Content",
    items: [
      { href: "/admin/projects", label: "Projects", icon: FolderKanban },
      { href: "/admin/achievements", label: "Achievements", icon: Award },
      { href: "/admin/experiences", label: "Experience", icon: Briefcase },
      { href: "/admin/ventures", label: "Ventures", icon: Rocket },
      { href: "/admin/events", label: "Leadership", icon: Users },
      { href: "/admin/skills", label: "Skills", icon: Sparkles },
      { href: "/admin/creative", label: "Creative", icon: Palette },
      { href: "/admin/documents", label: "Documents", icon: FileBadge },
      { href: "/admin/blog", label: "Blog", icon: BookOpen },
      { href: "/admin/testimonials", label: "Testimonials", icon: MessageSquareQuote },
    ],
  },
  {
    group: "Site",
    items: [
      { href: "/admin/hero", label: "Hero photo", icon: ImageUp },
      { href: "/admin/stats", label: "Home stats", icon: ChartColumn },
      { href: "/admin/media", label: "Media library", icon: Library },
      { href: "/admin/settings", label: "Settings", icon: Settings },
      { href: "/admin/account", label: "Account", icon: UserCog },
    ],
  },
] as const;

export function AdminSidebarNav({ unread }: { unread: number }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the mobile menu after navigating.
  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="admin-nav"
        className="flex items-center gap-2 rounded-xl border-2 border-fg px-3 py-2 text-sm font-semibold md:hidden"
      >
        {open ? <X className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
        Menu
        {unread > 0 && <span className="rounded-full bg-accent px-1.5 font-mono text-[10px] text-on-accent">{unread}</span>}
      </button>
      <nav id="admin-nav" aria-label="Admin" className={cn("mt-4 flex-col gap-6 md:mt-0 md:flex", open ? "flex" : "hidden")}>
        {adminNav.map(({ group, items }) => (
          <div key={group}>
            <p className="mb-2 px-3 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">{group}</p>
            <ul className="flex flex-col gap-0.5">
              {items.map((item) => {
                const { href, label, icon: Icon } = item;
                const active = pathname === href || pathname.startsWith(`${href}/`);
                const count = "badge" in item && item.badge === "unread" ? unread : 0;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border-2 px-3 py-2 text-sm font-medium transition-colors",
                        active ? "border-fg bg-accent text-on-accent shadow-[3px_3px_0_0_var(--fg)]" : "border-transparent text-muted hover:bg-fg/[0.05] hover:text-fg",
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                      <span className="flex-1">{label}</span>
                      {count > 0 && (
                        <span className={cn("rounded-full px-2 font-mono text-[10px] font-bold", active ? "bg-fg text-bg" : "bg-accent text-on-accent")}>
                          {count}
                          <span className="sr-only"> unread</span>
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted hover:text-fg">
          <ExternalLink className="size-4" aria-hidden />
          View site
        </Link>
      </nav>
    </>
  );
}
