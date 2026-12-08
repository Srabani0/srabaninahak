"use client";

import { Briefcase, Copy, CornerDownLeft, Download, FileText, Moon, Search, Volume2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useExperience } from "@/components/animations/experience-provider";
import { getLenis } from "@/components/animations/smooth-scroll";
import { SocialIcon } from "@/components/layout/social-icon";
import { cn, whatsappLink } from "@/lib/utils";
import type { SearchIndex, SearchItem } from "@/types/search";
import { soundStore } from "../sound";

interface ActionItem {
  id: string;
  group: "Actions";
  title: string;
  subtitle?: string;
  keywords?: string;
  icon: React.ReactNode;
  run: () => void | Promise<void>;
}
type Entry = (SearchItem & { icon?: undefined; run?: undefined }) | ActionItem;

/** Simple fuzzy score: substring beats subsequence; title beats keywords. 0 = no match. */
function score(query: string, entry: Entry): number {
  const q = query.toLowerCase().trim();
  if (!q) return 1;
  const title = entry.title.toLowerCase();
  const hay = `${title} ${entry.subtitle ?? ""} ${entry.keywords ?? ""}`.toLowerCase();
  if (title.startsWith(q)) return 100;
  if (title.includes(q)) return 80 - title.indexOf(q);
  if (hay.includes(q)) return 50;
  let i = 0;
  for (const ch of title) if (ch === q[i]) i++;
  return i === q.length ? 20 : 0;
}

let indexPromise: Promise<SearchIndex> | null = null;
const loadIndex = () => (indexPromise ??= fetch("/api/search-index").then((r) => r.json() as Promise<SearchIndex>));

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { mode, setMode } = useExperience();
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  useEffect(() => {
    void loadIndex().then(setIndex).catch(() => setNotice("Couldn't load search — actions still work."));
  }, []);

  // Open/close side effects: focus, scroll lock, restore focus.
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    setQuery("");
    setActive(0);
    setNotice(null);
    getLenis()?.stop();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      document.body.style.overflow = overflow;
      getLenis()?.start();
      prev?.focus?.();
    };
  }, [open]);

  const actions: ActionItem[] = useMemo(() => {
    const c = index?.contact;
    const list: ActionItem[] = [];
    if (c?.email)
      list.push({
        id: "copy-email",
        group: "Actions",
        title: "Copy email",
        subtitle: c.email,
        keywords: "mail contact",
        icon: <Copy className="size-4" />,
        run: async () => {
          await navigator.clipboard.writeText(c.email);
          setNotice(`Copied ${c.email}`);
        },
      });
    if (c?.whatsappNumber)
      list.push({ id: "whatsapp", group: "Actions", title: "Open WhatsApp", keywords: "chat message phone", icon: <SocialIcon platform="whatsapp" className="size-4" />, run: () => void window.open(whatsappLink(c.whatsappNumber, c.whatsappMessage), "_blank", "noopener") });
    list.push({
      id: "resume",
      group: "Actions",
      title: "Download resume",
      keywords: "cv pdf",
      icon: <Download className="size-4" />,
      run: () => (c?.resumeUrl ? void window.open(c.resumeUrl, "_blank", "noopener") : router.push("/resume")),
    });
    list.push({ id: "theme", group: "Actions", title: "Toggle theme", subtitle: resolvedTheme === "dark" ? "Switch to paper" : "Switch to blueprint", keywords: "dark light mode", icon: <Moon className="size-4" />, run: () => setTheme(resolvedTheme === "dark" ? "light" : "dark") });
    list.push({ id: "mode", group: "Actions", title: mode === "recruiter" ? "Switch to Explorer mode" : "Switch to Recruiter mode", keywords: "recruiter explorer motion summary", icon: <Briefcase className="size-4" />, run: () => setMode(mode === "recruiter" ? "explorer" : "recruiter") });
    list.push({ id: "sound", group: "Actions", title: soundStore.get() ? "Turn sounds off" : "Turn sounds on", keywords: "audio click", icon: <Volume2 className="size-4" />, run: () => soundStore.set(!soundStore.get()) });
    return list;
  }, [index, resolvedTheme, setTheme, mode, setMode, router]);

  const results = useMemo(() => {
    const entries: Entry[] = [...actions, ...(index?.items ?? [])];
    const scored = entries.map((e) => ({ e, s: score(query, e) })).filter((x) => x.s > 0);
    if (query.trim()) scored.sort((a, b) => b.s - a.s);
    return scored.slice(0, query.trim() ? 40 : 20).map((x) => x.e);
  }, [actions, index, query]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const execute = async (entry: Entry | undefined) => {
    if (!entry) return;
    if ("run" in entry && entry.run) {
      await entry.run();
      if (entry.id !== "copy-email") onClose();
      return;
    }
    onClose();
    router.push(entry.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      void execute(results[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "Tab") {
      e.preventDefault(); // focus stays in the input (listbox uses aria-activedescendant)
    }
  };

  if (!open) return null;

  let lastGroup = "";
  return createPortal(
    <div className="fixed inset-0 z-[96] flex items-start justify-center bg-fg/30 px-4 pt-[12vh] backdrop-blur-[2px] animate-[fade-in_0.15s_ease-out]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Command palette" className="w-full max-w-xl overflow-hidden rounded-3xl border-2 border-fg bg-surface shadow-ink-lg">
        <div className="flex items-center gap-3 border-b-2 border-fg/10 px-5">
          <Search className="size-5 shrink-0 text-muted" aria-hidden />
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
            aria-autocomplete="list"
            aria-label="Search the site"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search projects, achievements, pages… or type a command"
            className="h-16 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
          />
          <kbd className="rounded-md border border-line px-1.5 py-0.5 font-mono text-[10px] text-muted">esc</kbd>
        </div>

        <ul ref={listRef} id={listId} role="listbox" aria-label="Results" className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && <li className="px-4 py-10 text-center font-hand text-2xl text-muted">nothing matches “{query}”</li>}
          {results.map((entry, i) => {
            const header = entry.group !== lastGroup ? entry.group : null;
            lastGroup = entry.group;
            return (
              <li key={entry.id} role="presentation">
                {header && <p className="px-3 pb-1 pt-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted" aria-hidden>{header}</p>}
                <div
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  data-index={i}
                  onMouseMove={() => setActive(i)}
                  onClick={() => void execute(entry)}
                  className={cn("flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5", i === active ? "bg-fg text-bg" : "")}
                >
                  <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg border", i === active ? "border-bg/30" : "border-line")} aria-hidden>
                    {"icon" in entry && entry.icon ? entry.icon : <FileText className="size-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{entry.title}</span>
                    {entry.subtitle && <span className={cn("block truncate text-xs", i === active ? "text-bg/70" : "text-muted")}>{entry.subtitle}</span>}
                  </span>
                  {i === active && <CornerDownLeft className="size-4 shrink-0 opacity-70" aria-hidden />}
                </div>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center justify-between border-t-2 border-fg/10 px-5 py-2.5 font-mono text-[10px] text-muted">
          <span aria-live="polite">{notice ?? (index ? `${index.items.length} items` : "loading…")}</span>
          <span>↑↓ navigate · ↵ open</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
