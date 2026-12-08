import { db } from "@/db/client";
import { pageViews } from "@/db/schema";
import { SESSION_COOKIE } from "@/lib/auth/session";

/**
 * Privacy-friendly page-view beacon: stores the path and the referring *hostname* only.
 * No IP, no cookies set, no user agent stored. Bots, the admin's own visits and
 * cross-origin posts are ignored.
 */
export const runtime = "nodejs";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|lighthouse|headless|playwright|puppeteer/i;

export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  try {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host && new URL(origin).host !== host) return done;
    if (BOT.test(request.headers.get("user-agent") ?? "")) return done;
    if ((request.headers.get("cookie") ?? "").includes(`${SESSION_COOKIE}=`)) return done;

    const body = (await request.json().catch(() => null)) as { path?: unknown; referrer?: unknown } | null;
    const path = typeof body?.path === "string" ? body.path.split(/[?#]/)[0]!.slice(0, 512) : "";
    if (!path.startsWith("/") || path.startsWith("/admin") || path.startsWith("/api")) return done;

    let referrer: string | null = null;
    if (typeof body?.referrer === "string" && body.referrer) {
      try {
        const refHost = new URL(body.referrer).host;
        if (refHost && refHost !== host) referrer = refHost.slice(0, 255);
      } catch {
        /* ignore malformed referrers */
      }
    }

    await db.insert(pageViews).values({ path, referrer });
  } catch (error) {
    console.error("[track]", error);
  }
  return done;
}
