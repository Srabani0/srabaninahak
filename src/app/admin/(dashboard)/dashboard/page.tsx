import { count, desc, eq, gte, sql } from "drizzle-orm";
import { ArrowRight, Eye, Inbox, Plus, Settings } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ViewsChart, type DayViews } from "@/components/admin/views-chart";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { requireAdmin } from "@/lib/auth/server";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

const COUNTED = [
  { key: "projects", label: "Projects", table: s.projects },
  { key: "achievements", label: "Achievements", table: s.achievements },
  { key: "experiences", label: "Experience", table: s.experiences },
  { key: "ventures", label: "Ventures", table: s.ventures },
  { key: "events", label: "Leadership", table: s.events },
  { key: "skills", label: "Skills", table: s.skills },
  { key: "blog", label: "Posts", table: s.blogPosts },
  { key: "testimonials", label: "Testimonials", table: s.testimonials },
] as const;

function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
}

export default async function DashboardPage() {
  const admin = await requireAdmin();

  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 29);

  const [contentCounts, [docs], [creative], [unread], recent, daily, topPages, topRefs] = await Promise.all([
    // One round-trip for all content counts (Neon latency adds up quickly).
    db.execute<{ key: string; total: number; live: number }>(sql.join(
      COUNTED.map(
        (c) => sql`SELECT ${c.key}::text AS key, count(*)::int AS total, count(*) FILTER (WHERE status = 'published')::int AS live FROM ${c.table}`,
      ),
      sql` UNION ALL `,
    )),
    db.select({ total: count(), live: sql<number>`count(*) FILTER (WHERE ${s.documents.isPublic})::int` }).from(s.documents),
    db.select({ n: count() }).from(s.media).where(eq(s.media.entityType, "creative")),
    db.select({ n: count() }).from(s.messages).where(eq(s.messages.status, "new")),
    db.select().from(s.messages).orderBy(desc(s.messages.createdAt)).limit(5),
    db
      .select({ day: sql<string>`to_char(${s.pageViews.createdAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD')`, n: count() })
      .from(s.pageViews)
      .where(gte(s.pageViews.createdAt, since))
      .groupBy(sql`1`),
    db
      .select({ path: s.pageViews.path, n: count() })
      .from(s.pageViews)
      .where(gte(s.pageViews.createdAt, since))
      .groupBy(s.pageViews.path)
      .orderBy(desc(count()))
      .limit(6),
    db
      .select({ ref: s.pageViews.referrer, n: count() })
      .from(s.pageViews)
      .where(sql`${s.pageViews.createdAt} >= ${since} AND ${s.pageViews.referrer} IS NOT NULL`)
      .groupBy(s.pageViews.referrer)
      .orderBy(desc(count()))
      .limit(5),
  ]);

  const byDay = new Map(daily.map((d) => [d.day, d.n]));
  const days: DayViews[] = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(since);
    d.setUTCDate(since.getUTCDate() + i);
    const key = isoDay(d);
    return { date: key, views: byDay.get(key) ?? 0 };
  });
  const views30 = days.reduce((a, d) => a + d.views, 0);
  const views7 = days.slice(-7).reduce((a, d) => a + d.views, 0);
  const prev7 = days.slice(-14, -7).reduce((a, d) => a + d.views, 0);
  const trend = prev7 ? Math.round(((views7 - prev7) / prev7) * 100) : null;

  const counts = new Map(contentCounts.rows.map((r) => [r.key, r]));
  const drafts = contentCounts.rows.reduce((a, r) => a + (r.total - r.live), 0);

  const hero = [
    { label: "Views · 30 days", value: views30, note: `${views7} this week${trend !== null ? ` (${trend >= 0 ? "+" : ""}${trend}% vs last)` : ""}` },
    { label: "Unread messages", value: unread?.n ?? 0, note: "", href: "/admin/messages?filter=new" },
    { label: "Drafts waiting", value: drafts, note: "unpublished items" },
  ];

  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-hand text-2xl text-accent-ink">hello again ✶</p>
          <h1 className="mt-1 text-4xl font-bold">Dashboard</h1>
          {admin.lastLoginAt && <p className="mt-2 text-sm text-muted">Last sign-in: {formatDate(admin.lastLoginAt)}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/projects/new" className={buttonVariants({ size: "sm" })}>
            <Plus aria-hidden /> New project
          </Link>
          <Link href="/admin/blog/new" className={buttonVariants({ size: "sm", variant: "outline" })}>
            <Plus aria-hidden /> New post
          </Link>
          <Link href="/admin/settings" className={buttonVariants({ size: "sm", variant: "ghost" })}>
            <Settings aria-hidden /> Settings
          </Link>
        </div>
      </div>

      <dl className="mt-10 grid gap-5 sm:grid-cols-3">
        {hero.map((h) => {
          const inner = (
            <>
              <dt className="font-mono text-xs uppercase tracking-widest text-muted">{h.label}</dt>
              <dd className="mt-3 font-display text-5xl font-bold">{h.value.toLocaleString("en-IN")}</dd>
              {h.note && <dd className="mt-1 text-xs text-muted">{h.note}</dd>}
            </>
          );
          return (
            <div key={h.label} className="rounded-2xl border-2 border-fg bg-surface p-6 shadow-[4px_4px_0_0_var(--fg)]">
              {h.href ? (
                <Link href={h.href} className="block">
                  {inner}
                </Link>
              ) : (
                inner
              )}
            </div>
          );
        })}
      </dl>

      <section aria-labelledby="views-title" className="mt-8 rounded-3xl border-2 border-fg bg-surface p-6 shadow-[5px_5px_0_0_var(--fg)] sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="views-title" className="text-xl font-bold">
            Page views per day
          </h2>
          <span className="font-mono text-xs text-muted">last 30 days · your own visits aren&apos;t counted</span>
        </div>
        <div className="mt-6">
          {views30 === 0 ? (
            <p className="rounded-2xl border-2 border-dashed border-line px-6 py-12 text-center text-sm text-muted">
              No visits recorded yet. Views appear here once people browse the public site (visits while you&apos;re signed in are skipped).
            </p>
          ) : (
            <ViewsChart days={days} />
          )}
        </div>
        {views30 > 0 && (
          <div className="mt-8 grid gap-8 border-t border-line pt-6 md:grid-cols-2">
            <RankList title="Top pages" rows={topPages.map((p) => ({ label: p.path, n: p.n }))} />
            <RankList title="Top referrers" rows={topRefs.map((r) => ({ label: r.ref ?? "", n: r.n }))} empty="No external referrers yet." />
          </div>
        )}
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <section aria-labelledby="recent-title" className="rounded-3xl border-2 border-fg bg-surface p-6 shadow-[5px_5px_0_0_var(--fg)] sm:p-8">
          <div className="flex items-baseline justify-between">
            <h2 id="recent-title" className="text-xl font-bold">
              Recent messages
            </h2>
            <Link href="/admin/messages" className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
              Inbox <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          {recent.length === 0 ? (
            <div className="mt-6 py-8 text-center text-sm text-muted">
              <Inbox className="mx-auto mb-2 size-6" aria-hidden />
              No messages yet.
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {recent.map((m) => (
                <li key={m.id} className="flex items-start gap-3 py-3">
                  <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", m.status === "new" ? "bg-accent" : "bg-line")} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="flex justify-between gap-2">
                      <span className={cn("truncate", m.status === "new" && "font-bold")}>{m.name}</span>
                      <span className="shrink-0 font-mono text-[11px] text-muted">{formatDate(m.createdAt)}</span>
                    </p>
                    <p className="truncate text-sm text-muted">{m.subject || m.message}</p>
                    <span className="sr-only">{m.status === "new" ? "Unread" : m.status}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="content-title" className="rounded-3xl border-2 border-fg bg-surface p-6 shadow-[5px_5px_0_0_var(--fg)]">
          <h2 id="content-title" className="text-xl font-bold">
            Content
          </h2>
          <ul className="mt-4 divide-y divide-line text-sm">
            {[...COUNTED.map((c) => ({ key: c.key, label: c.label, ...(counts.get(c.key) ?? { total: 0, live: 0 }) })), { key: "documents", label: "Documents", total: docs?.total ?? 0, live: docs?.live ?? 0 }, { key: "creative", label: "Creative", total: creative?.n ?? 0, live: creative?.n ?? 0 }].map((c) => (
              <li key={c.key}>
                <Link href={`/admin/${c.key}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-accent-ink">
                  <span>{c.label}</span>
                  <span className="font-mono text-xs">
                    <span className="font-bold">{c.live}</span>
                    <span className="text-muted"> live</span>
                    {c.total - c.live > 0 && <span className="text-muted"> · {c.total - c.live} hidden</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/" target="_blank" className="mt-4 inline-flex items-center gap-2 text-sm text-muted hover:text-fg">
            <Eye className="size-4" aria-hidden /> View the live site
          </Link>
        </section>
      </div>
    </div>
  );
}

function RankList({ title, rows, empty }: { title: string; rows: { label: string; n: number }[]; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <div>
      <h3 className="font-mono text-xs uppercase tracking-widest text-muted">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{empty ?? "Nothing yet."}</p>
      ) : (
        <ol className="mt-3 space-y-2">
          {rows.map((r) => (
            <li key={r.label} className="relative overflow-hidden rounded-lg px-3 py-1.5 text-sm">
              <span aria-hidden className="absolute inset-y-0 left-0 rounded-lg bg-accent/20" style={{ width: `${(r.n / max) * 100}%` }} />
              <span className="relative flex justify-between gap-3">
                <span className="truncate font-mono text-xs">{r.label}</span>
                <span className="font-mono text-xs font-bold">{r.n}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
