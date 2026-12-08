import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import type { Metadata } from "next";

import { MessageInbox, type InboxFilter, type InboxMessage } from "@/components/admin/message-inbox";
import { db } from "@/db/client";
import { messages, messageStatus } from "@/db/schema";
import { getSiteSettings } from "@/db/queries/settings";
import { requireAdmin } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Messages" };

const PAGE_SIZE = 30;
type Status = (typeof messageStatus.enumValues)[number];
const FILTERS: readonly InboxFilter[] = ["inbox", "new", "replied", "archived", "all"];

type SearchParams = Promise<{ filter?: string; q?: string; page?: string }>;

export default async function MessagesPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const filter: InboxFilter = (FILTERS as readonly string[]).includes(sp.filter ?? "") ? (sp.filter as InboxFilter) : "inbox";
  const q = (sp.q ?? "").trim().slice(0, 100);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const conditions: SQL[] = [];
  if (filter === "inbox") conditions.push(or(eq(messages.status, "new"), eq(messages.status, "read"), eq(messages.status, "replied"))!);
  else if (filter !== "all") conditions.push(eq(messages.status, filter as Status));
  if (q) {
    // Escape LIKE wildcards (and the escape char itself) so they match literally.
    const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    conditions.push(or(ilike(messages.name, like), ilike(messages.email, like), ilike(messages.subject, like), ilike(messages.message, like))!);
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const [rows, [total], counts, settings] = await Promise.all([
    db
      .select()
      .from(messages)
      .where(where)
      .orderBy(desc(messages.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(messages).where(where),
    db.select({ status: messages.status, n: count() }).from(messages).groupBy(messages.status),
    getSiteSettings(),
  ]);

  const byStatus = Object.fromEntries(counts.map((c) => [c.status, c.n])) as Partial<Record<Status, number>>;
  const list: InboxMessage[] = rows.map((m) => ({
    id: m.id,
    name: m.name,
    email: m.email,
    phone: m.phone,
    subject: m.subject,
    message: m.message,
    source: m.source,
    status: m.status,
    createdAt: m.createdAt.toISOString(),
  }));

  return (
    <MessageInbox
      messages={list}
      filter={filter}
      query={q}
      page={page}
      pageCount={Math.max(1, Math.ceil((total?.n ?? 0) / PAGE_SIZE))}
      counts={{
        inbox: (byStatus.new ?? 0) + (byStatus.read ?? 0) + (byStatus.replied ?? 0),
        new: byStatus.new ?? 0,
        replied: byStatus.replied ?? 0,
        archived: byStatus.archived ?? 0,
        all: Object.values(byStatus).reduce((a, b) => a + (b ?? 0), 0),
      }}
      ownerName={settings?.ownerName ?? "Srabani"}
    />
  );
}
