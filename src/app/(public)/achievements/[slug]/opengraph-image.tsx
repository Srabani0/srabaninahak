import { getAchievementBySlug } from "@/db/queries/content";
import { LEVEL_LABEL, OUTCOME_LABEL } from "@/lib/achievements";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og/render";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Achievement";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const data = await getAchievementBySlug((await params).slug);
  const a = data?.achievement;
  return renderOgImage({
    kicker: "achievement unlocked ✶",
    title: a?.title ?? "Achievement",
    subtitle: a ? [a.organizer, a.date.slice(0, 4)].filter(Boolean).join(" · ") : null,
    badge: a ? `${OUTCOME_LABEL[a.outcome]} · ${LEVEL_LABEL[a.level]}` : null,
  });
}
