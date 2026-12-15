import { NextResponse, type NextRequest } from "next/server";

import { getSiteSettings } from "@/db/queries/settings";
import { downloadUrl } from "@/lib/cloudinary/loader";
import { DEFAULT_RESUME_PDF } from "@/lib/site";

/**
 * Stable résumé address (/resume.pdf) to share anywhere. Sends visitors to the PDF uploaded in
 * Admin → Settings → Résumé, or to the one shipped with the site when none is uploaded.
 */
export async function GET(req: NextRequest) {
  const settings = await getSiteSettings().catch(() => null);
  return NextResponse.redirect(new URL(downloadUrl(settings?.resumeUrl || DEFAULT_RESUME_PDF), req.nextUrl.origin), 307);
}
