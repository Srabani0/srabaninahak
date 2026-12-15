import { getProjectBySlug } from "@/db/queries/content";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og/render";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Project case study";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const data = await getProjectBySlug((await params).slug);
  return renderOgImage({
    kicker: "case study",
    title: data?.project.title ?? "Project",
    subtitle: data?.project.summary,
    badge: data?.project.category,
    imageUrl: data?.project.coverImageUrl,
  });
}
