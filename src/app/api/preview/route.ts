import { draftMode } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { getCurrentAdmin } from "@/lib/auth/server";

/** Admin-only: turns on Next.js draft mode so unpublished items render, then opens the page. */
export async function GET(request: NextRequest) {
  const admin = await getCurrentAdmin();
  if (!admin) return new NextResponse("Not found", { status: 404 });

  const path = request.nextUrl.searchParams.get("path") ?? "/";
  // Same-site paths only — never an open redirect.
  const safe = path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : "/";

  (await draftMode()).enable();
  return NextResponse.redirect(new URL(safe, request.url));
}
