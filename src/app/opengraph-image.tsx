import { getSiteSettings } from "@/db/queries/settings";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og/render";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Srabani — Full-stack developer & UI/UX designer";
export const revalidate = 3600;

export default async function Image() {
  const s = await getSiteSettings();
  return renderOgImage({
    kicker: "sketch → code",
    title: s?.heroTitle || "Full-stack developer & UI/UX designer",
    subtitle: s?.heroRoles.join(" · "),
  });
}
