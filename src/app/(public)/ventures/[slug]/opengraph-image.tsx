import { getVentureBySlug } from "@/db/queries/content";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og/render";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Venture";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const data = await getVentureBySlug((await params).slug);
  return renderOgImage({ kicker: "venture", title: data?.venture.name ?? "Venture", subtitle: data?.venture.tagline, badge: data?.venture.stage });
}
