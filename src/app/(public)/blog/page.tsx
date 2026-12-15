import type { Metadata } from "next";
import Link from "next/link";

import { Reveal } from "@/components/animations/reveal";
import { EmptyState, PageHeader } from "@/components/sections/page-header";
import { Chip } from "@/components/ui/chip";
import { SmartImage } from "@/components/ui/smart-image";
import { getBlogPosts } from "@/db/queries/content";
import { sectionRobots } from "@/db/queries/sections";
import { formatDate } from "@/lib/utils";

export const revalidate = 3600;
const metadata: Metadata = { title: "Blog", alternates: { canonical: "/blog" }, description: "Notes on design, building and learning." };
export const generateMetadata = async (): Promise<Metadata> => ({ ...metadata, robots: await sectionRobots("/blog") });

export default async function BlogPage() {
  const posts = await getBlogPosts();
  return (
    <>
      <PageHeader eyebrow="notes from the margin" title="Writing" description="Thoughts on sketching, building, testing and learning in public." />
      <section className="container-page py-16">
        {posts.length === 0 && <EmptyState title="nothing written yet" message="Posts will appear here." />}
        <ul className="divide-y-2 divide-fg/10 border-y-2 border-fg/10">
          {posts.map((p, i) => (
            <Reveal as="li" key={p.slug} delay={i * 0.05}>
              <Link href={`/blog/${p.slug}`} data-cursor="Read" className="group grid gap-6 py-10 md:grid-cols-[1fr_2fr_14rem] md:items-center">
                <p className="font-mono text-sm text-muted">
                  {formatDate(p.publishedAt)} · {p.readingMinutes} min read
                </p>
                <div>
                  <h2 className="text-3xl font-bold transition-colors group-hover:text-accent-ink">{p.title}</h2>
                  <p className="mt-2 text-muted">{p.excerpt}</p>
                  {p.tags.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-1.5">
                      {p.tags.map((t) => (
                        <li key={t}>
                          <Chip>#{t}</Chip>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {p.coverImageUrl && (
                  <span className="relative hidden aspect-[4/3] overflow-hidden rounded-2xl border-2 border-fg md:block">
                    <SmartImage src={p.coverImageUrl} alt={p.coverImageAlt ?? ""} fill sizes="224px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                  </span>
                )}
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>
    </>
  );
}
