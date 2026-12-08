import { draftMode } from "next/headers";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PreviewBanner } from "@/components/layout/preview-banner";

import { Reveal } from "@/components/animations/reveal";
import { SplitText } from "@/components/animations/split-text";
import { RichText } from "@/components/content/rich-text";
import { ArticleJsonLd } from "@/components/seo/json-ld";
import { BackLink } from "@/components/ui/back-link";
import { Chip } from "@/components/ui/chip";
import { SmartImage } from "@/components/ui/smart-image";
import { getBlogPostBySlug, getBlogPosts } from "@/db/queries/content";
import { getSiteSettings } from "@/db/queries/settings";
import { siteUrl } from "@/lib/site";
import { formatDate } from "@/lib/utils";

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getBlogPosts()).map((p) => ({ slug: p.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const post = await getBlogPostBySlug((await params).slug, (await draftMode()).isEnabled);
  if (!post) return { title: "Post not found" };
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { type: "article", title: post.title, description: post.excerpt, publishedTime: post.publishedAt?.toISOString(), tags: post.tags },
  };
}

export default async function BlogPostPage({ params }: Params) {
  const slug = (await params).slug;
  const preview = (await draftMode()).isEnabled;
  const [post, settings] = await Promise.all([getBlogPostBySlug(slug, preview), getSiteSettings()]);
  if (!post) notFound();

  return (
    <article>
      <PreviewBanner path={`/blog/${slug}`} isDraft={post.status !== "published"} />
      <ArticleJsonLd
        title={post.title}
        description={post.excerpt}
        url={`${siteUrl}/blog/${post.slug}`}
        datePublished={post.publishedAt?.toISOString()}
        image={post.coverImageUrl}
        author={settings?.ownerName ?? "Srabani"}
      />
      <header className="bg-dots dark:bg-blueprint border-b border-line">
        <div className="container-page max-w-4xl pb-14 pt-12 sm:pt-16">
          <BackLink href="/blog" label="All writing" />
          <p className="mt-8 font-mono text-sm text-muted">
            <time dateTime={post.publishedAt?.toISOString()}>{formatDate(post.publishedAt)}</time> · {post.readingMinutes} min read
          </p>
          <SplitText as="h1" immediate text={post.title} className="mt-3 block text-display-lg font-bold" />
          {post.excerpt && (
            <Reveal immediate delay={0.3} as="p" className="mt-5 text-xl text-muted">
              {post.excerpt}
            </Reveal>
          )}
        </div>
      </header>
      {post.coverImageUrl && (
        <div className="container-page max-w-5xl pt-12">
          <div className="relative aspect-[16/9] overflow-hidden rounded-[2rem] border-2 border-fg">
            <SmartImage src={post.coverImageUrl} alt={post.coverImageAlt ?? ""} fill priority sizes="(min-width: 1024px) 1000px, 100vw" className="object-cover" />
          </div>
        </div>
      )}
      <div className="container-page max-w-3xl py-16">
        <RichText content={post.content} />
        {post.tags.length > 0 && (
          <ul className="mt-12 flex flex-wrap gap-2 border-t border-line pt-8" aria-label="Tags">
            {post.tags.map((t) => (
              <li key={t}>
                <Chip>#{t}</Chip>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
