import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db/client";

export const dynamic = "force-dynamic";

/**
 * Health check for Docker / load balancers.
 * - GET /api/health        → liveness: the server is up (no external calls, always fast).
 * - GET /api/health?db=1   → readiness: also checks the database answers within 5 s.
 * Reveals nothing beyond ok / not ok.
 */
export async function GET(req: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (new URL(req.url).searchParams.get("db") !== "1") {
    return NextResponse.json({ status: "ok" }, { headers });
  }
  try {
    await Promise.race([
      db.execute(sql`select 1`),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 5000)),
    ]);
    return NextResponse.json({ status: "ok", db: "ok" }, { headers });
  } catch {
    return NextResponse.json({ status: "degraded", db: "unreachable" }, { status: 503, headers });
  }
}
