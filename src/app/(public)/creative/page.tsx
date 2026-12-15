import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";

import { SketchCircle } from "@/components/animations/draw-svg";
import { Magnetic } from "@/components/animations/magnetic";
import { Reveal } from "@/components/animations/reveal";
import { toGalleryItems } from "@/components/content/gallery-items";
import { MediaGallery } from "@/components/content/media-gallery";
import { SocialIcon } from "@/components/layout/social-icon";
import { EmptyState, PageHeader } from "@/components/sections/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { SmartImage } from "@/components/ui/smart-image";
import { getMedia } from "@/db/queries/content";
import { getCreativePosts, sectionRobots } from "@/db/queries/sections";
import { getSiteSettings } from "@/db/queries/settings";

export const revalidate = 3600;
export const generateMetadata = async (): Promise<Metadata> => ({
  title: "Creative",
  description: "Posters, social posts and visual experiments by Srabani Nahak.",
  alternates: { canonical: "/creative" },
  robots: await sectionRobots("/creative"),
});

/** The Instagram button only appears when a URL is filled in Admin → Settings → Creative. */
export default async function CreativePage() {
  const [settings, media, posts] = await Promise.all([getSiteSettings(), getMedia("creative"), getCreativePosts()]);
  const c = settings?.creative;

  return (
    <>
      <PageHeader eyebrow="beyond code" title="Creative" description="Where I think out loud about creativity, critical thinking and turning creative skills into income." />

      {c?.tagline && (
        <section className="container-page py-20">
          <Reveal>
            <div className="rounded-[2.5rem] border-2 border-fg bg-gradient-to-br from-[#fde68a] via-[#fdba74] to-[#f9a8d4] p-8 text-ink shadow-ink-lg sm:p-14">
              <h2 className="text-display-lg font-bold">
                <span className="relative inline-block">
                  {c.tagline}
                  <SketchCircle className="text-ink" />
                </span>
              </h2>
              <p className="mt-6 max-w-xl text-lg">{c.description}</p>
              <ul className="mt-6 flex flex-wrap gap-2">
                {c.topics.map((t) => (
                  <li key={t}>
                    <Chip className="border-ink/30 bg-white/60 text-ink">{t}</Chip>
                  </li>
                ))}
              </ul>
              {c.instagramUrl && (
                <Magnetic className="mt-10">
                  <a href={c.instagramUrl} target="_blank" rel="noopener noreferrer" data-cursor="Open" className={buttonVariants({ variant: "ink", size: "lg" })}>
                    <SocialIcon platform="instagram" className="size-4" /> Follow on Instagram <ArrowUpRight aria-hidden />
                  </a>
                </Magnetic>
              )}
            </div>
          </Reveal>
        </section>
      )}

      <section className="container-page pb-12 pt-8" aria-labelledby="work">
        <h2 id="work" className="text-display-md font-bold">
          Creative work
        </h2>
        {posts.length > 0 && (
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => {
              const card = (
                <>
                  <span className="relative block aspect-square overflow-hidden rounded-3xl border-2 border-fg">
                    <SmartImage src={p.image!.url} alt={p.image!.alt || p.caption || "Creative piece"} fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-cover" />
                  </span>
                  {p.caption && <span className="mt-3 block">{p.caption}</span>}
                </>
              );
              return (
                <li key={p.image!.url}>
                  {p.url ? (
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="block hover:text-accent-ink">
                      {card}
                    </a>
                  ) : (
                    card
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {media.length > 0 && <MediaGallery items={toGalleryItems(media)} className="mt-10" />}
        {media.length + posts.length === 0 && (
          <div className="mt-10">
            <EmptyState title="sketchbook's empty" message="Nothing to show here yet. The case studies are a better place to start." />
          </div>
        )}
      </section>
    </>
  );
}
