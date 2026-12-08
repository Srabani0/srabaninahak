import { getBlogPostBySlug } from "@/db/queries/content";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og/render";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Blog post";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const post = await getBlogPostBySlug((await params).slug);
  return renderOgImage({ kicker: "notes from the margin", title: post?.title ?? "Writing", subtitle: post?.excerpt, badge: post ? `${post.readingMinutes} min read` : null });
}
