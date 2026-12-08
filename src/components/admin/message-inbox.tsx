"use client";

import { Archive, ArrowLeft, Check, ChevronLeft, ChevronRight, Inbox, Mail, MailOpen, MessageCircle, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { deleteMessagesAction, markReadAction, setMessageStatusAction } from "@/app/admin/(dashboard)/messages/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Input } from "@/components/ui/input";
import { cn, whatsappLink } from "@/lib/utils";

import { useConfirm } from "./confirm";

export type InboxFilter = "inbox" | "new" | "replied" | "archived" | "all";
type Status = "new" | "read" | "replied" | "archived";

export interface InboxMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  source: "form" | "whatsapp";
  status: Status;
  createdAt: string;
}

const FILTER_LABELS: Record<InboxFilter, string> = { inbox: "Inbox", new: "Unread", replied: "Replied", archived: "Archived", all: "All" };

function relativeTime(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function fullTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export function MessageInbox({
  messages: initial,
  filter,
  query,
  page,
  pageCount,
  counts,
  ownerName,
}: {
  messages: InboxMessage[];
  filter: InboxFilter;
  query: string;
  page: number;
  pageCount: number;
  counts: Record<InboxFilter, number>;
  ownerName: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const confirm = useConfirm();
  const [items, setItems] = useState(initial);
  const [openId, setOpenId] = useState<string | null>(null);
  const [search, setSearch] = useState(query);
  const [, startNav] = useTransition();

  const [lastInitial, setLastInitial] = useState(initial);
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setItems(initial);
  }

  const open = items.find((m) => m.id === openId) ?? null;

  const href = (next: Partial<{ filter: InboxFilter; q: string; page: number }>) => {
    const p = new URLSearchParams();
    const f = next.filter ?? filter;
    const qq = next.q ?? query;
    const pg = next.page ?? 1;
    if (f !== "inbox") p.set("filter", f);
    if (qq) p.set("q", qq);
    if (pg > 1) p.set("page", String(pg));
    const s = p.toString();
    return s ? `${pathname}?${s}` : pathname;
  };

  // Debounced search → URL.
  useEffect(() => {
    if (search.trim() === query) return;
    const t = setTimeout(() => startNav(() => router.replace(href({ q: search.trim() }))), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- href depends on props that change with the URL
  }, [search]);

  const openMessage = (m: InboxMessage) => {
    setOpenId(m.id);
    if (m.status === "new") {
      setItems((list) => list.map((x) => (x.id === m.id ? { ...x, status: "read" } : x)));
      void markReadAction(m.id).then(() => router.refresh());
    }
  };

  const setStatus = async (m: InboxMessage, status: Status, note?: string) => {
    const previous = items;
    setItems((list) => list.map((x) => (x.id === m.id ? { ...x, status } : x)));
    const res = await setMessageStatusAction([m.id], status);
    if (!res.ok) {
      setItems(previous);
      return void toast.error(res.error);
    }
    if (note) toast.success(note);
    router.refresh();
  };

  const remove = async (m: InboxMessage) => {
    const ok = await confirm({ title: `Delete the message from ${m.name}?`, body: "It will be gone for good.", confirmLabel: "Delete", danger: true });
    if (!ok) return;
    const res = await deleteMessagesAction([m.id]);
    if (!res.ok) return void toast.error(res.error);
    setItems((list) => list.filter((x) => x.id !== m.id));
    setOpenId(null);
    toast.success(res.message ?? "Deleted");
    router.refresh();
  };

  const replySubject = (m: InboxMessage) => `Re: ${m.subject || "your message"}`;
  const replyBody = (m: InboxMessage) =>
    `Hi ${m.name.split(" ")[0]},\n\nThanks for reaching out!\n\n\n— ${ownerName}\n\n> ${m.message.split("\n").join("\n> ")}`;

  return (
    <div className="max-w-6xl">
      <p className="font-hand text-2xl text-accent-ink">letters in the mailbox</p>
      <h1 className="text-3xl font-bold sm:text-4xl">Messages</h1>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <nav aria-label="Message folders" className="flex flex-wrap gap-1 rounded-xl border-2 border-line p-1">
          {(Object.keys(FILTER_LABELS) as InboxFilter[]).map((f) => (
            <Link
              key={f}
              href={href({ filter: f, q: query })}
              aria-current={filter === f ? "page" : undefined}
              className={cn("rounded-lg px-3 py-1.5 text-sm font-medium transition-colors", filter === f ? "bg-fg text-bg" : "text-muted hover:text-fg")}
            >
              {FILTER_LABELS[f]} <span className="font-mono text-xs opacity-70">{counts[f]}</span>
            </Link>
          ))}
        </nav>
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or text…" aria-label="Search messages" className="h-11 pl-11" />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
        {/* List */}
        <div className={cn("overflow-hidden rounded-3xl border-2 border-fg bg-surface shadow-[5px_5px_0_0_var(--fg)]", open && "hidden lg:block")}>
          {items.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Inbox className="mx-auto size-8 text-muted" aria-hidden />
              <p className="mt-3 font-hand text-2xl text-accent-ink">all quiet</p>
              <p className="mt-1 text-sm text-muted">{query ? "No messages match that search." : "No messages here yet."}</p>
            </div>
          ) : (
            <ul>
              {items.map((m) => (
                <li key={m.id} className="border-b border-line last:border-b-0">
                  <button
                    type="button"
                    onClick={() => openMessage(m)}
                    aria-current={openId === m.id ? "true" : undefined}
                    className={cn("flex w-full gap-3 px-4 py-4 text-left transition-colors hover:bg-fg/[0.03]", openId === m.id && "bg-accent/10")}
                  >
                    <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", m.status === "new" ? "bg-accent" : "bg-transparent")} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn("truncate", m.status === "new" ? "font-bold" : "font-medium")}>{m.name}</span>
                        <time dateTime={m.createdAt} className="shrink-0 font-mono text-[11px] text-muted">
                          {relativeTime(m.createdAt)}
                        </time>
                      </span>
                      <span className="block truncate text-sm">{m.subject || "(no subject)"}</span>
                      <span className="block truncate text-xs text-muted">{m.message}</span>
                      <span className="sr-only">{m.status === "new" ? "Unread" : m.status}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {pageCount > 1 && (
            <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm">
              {page > 1 ? (
                <Link href={href({ page: page - 1 })} className="inline-flex items-center gap-1 hover:underline">
                  <ChevronLeft className="size-4" aria-hidden /> Newer
                </Link>
              ) : (
                <span />
              )}
              <span className="font-mono text-xs text-muted">
                {page} / {pageCount}
              </span>
              {page < pageCount ? (
                <Link href={href({ page: page + 1 })} className="inline-flex items-center gap-1 hover:underline">
                  Older <ChevronRight className="size-4" aria-hidden />
                </Link>
              ) : (
                <span />
              )}
            </div>
          )}
        </div>

        {/* Reader */}
        <div className={cn(!open && "hidden lg:block")}>
          {open ? (
            <article aria-labelledby="msg-subject" className="rounded-3xl border-2 border-fg bg-surface p-6 shadow-[5px_5px_0_0_var(--fg)] sm:p-8">
              <button type="button" onClick={() => setOpenId(null)} className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-fg lg:hidden">
                <ArrowLeft className="size-4" aria-hidden /> Back to list
              </button>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 id="msg-subject" className="text-2xl font-bold">
                    {open.subject || "(no subject)"}
                  </h2>
                  <p className="mt-2 text-sm">
                    <span className="font-semibold">{open.name}</span> · <a href={`mailto:${open.email}`} className="underline decoration-dotted underline-offset-4">{open.email}</a>
                    {open.phone && <> · <span className="font-mono">{open.phone}</span></>}
                  </p>
                  <p className="mt-1 font-mono text-xs text-muted">
                    {fullTime(open.createdAt)} · via {open.source === "whatsapp" ? "WhatsApp preference" : "contact form"}
                  </p>
                </div>
                <span className={cn("rounded-full border-2 px-3 py-0.5 font-mono text-[11px] uppercase tracking-wider", open.status === "replied" ? "border-teal text-teal" : open.status === "archived" ? "border-line text-muted" : "border-fg")}>
                  {open.status}
                </span>
              </div>

              <div className="mt-6 whitespace-pre-wrap rounded-2xl border border-line bg-bg/50 p-5 text-[15px] leading-relaxed">{open.message}</div>

              <div className="mt-6 flex flex-wrap gap-2">
                <a
                  href={`mailto:${open.email}?subject=${encodeURIComponent(replySubject(open))}&body=${encodeURIComponent(replyBody(open))}`}
                  onClick={() => open.status !== "replied" && setStatus(open, "replied")}
                  className={buttonVariants({ size: "sm" })}
                >
                  <Mail aria-hidden /> Reply by email
                </a>
                {open.phone && (
                  <a
                    href={whatsappLink(open.phone, `Hi ${open.name.split(" ")[0]}! This is ${ownerName} — thanks for your message about “${open.subject || "your enquiry"}”.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => open.status !== "replied" && setStatus(open, "replied")}
                    className={buttonVariants({ size: "sm", variant: "outline" })}
                  >
                    <MessageCircle aria-hidden /> Reply on WhatsApp
                  </a>
                )}
                <CopyButton value={open.email} label="Copy email" />
              </div>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
                {open.status !== "replied" && (
                  <Button size="sm" variant="ghost" onClick={() => setStatus(open, "replied", "Marked as replied")}>
                    <Check aria-hidden /> Mark replied
                  </Button>
                )}
                {open.status !== "new" && (
                  <Button size="sm" variant="ghost" onClick={() => setStatus(open, "new", "Marked as unread")}>
                    <MailOpen aria-hidden /> Mark unread
                  </Button>
                )}
                {open.status !== "archived" ? (
                  <Button size="sm" variant="ghost" onClick={() => setStatus(open, "archived", "Archived")}>
                    <Archive aria-hidden /> Archive
                  </Button>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => setStatus(open, "read", "Moved to inbox")}>
                    <Inbox aria-hidden /> Unarchive
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => remove(open)} className="ml-auto text-[#b3301a] hover:bg-[#d93a1f]/10">
                  <Trash2 aria-hidden /> Delete
                </Button>
              </div>
            </article>
          ) : (
            <div className="grid h-full min-h-[300px] place-items-center rounded-3xl border-2 border-dashed border-line p-8 text-center text-muted">
              <div>
                <Mail className="mx-auto size-8" aria-hidden />
                <p className="mt-2 text-sm">Select a message to read it.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
