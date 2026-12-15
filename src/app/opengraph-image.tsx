import { getSiteSettings } from "@/db/queries/settings";
import { SITE_DEFAULTS } from "@/lib/site-config";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og/render";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Srabani Nahak — full-stack developer, UI/UX designer and startup founder";
export const revalidate = 3600;

export default async function Image() {
  const s = await getSiteSettings();
  return renderOgImage({
    kicker: "sketch → code",
    title: s?.ownerName || SITE_DEFAULTS.ownerName,
    subtitle: s?.heroTitle || SITE_DEFAULTS.headline,
  });
}
