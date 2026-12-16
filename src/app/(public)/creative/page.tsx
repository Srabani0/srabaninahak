import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SketchCircle } from "@/components/animations/draw-svg";
import { Magnetic } from "@/components/animations/magnetic";
import { Reveal } from "@/components/animations/reveal";
import { toGalleryItems } from "@/components/content/gallery-items";
import { MediaGallery } from "@/components/content/media-gallery";
import { SocialIcon } from "@/components/layout/social-icon";
import { PageHeader } from "@/components/sections/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { getMedia } from "@/db/queries/content";
import { getSiteSettings } from "@/db/queries/settings";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Creative",
  description: "Posters, social posts and visual experiments by Srabani Nahak.",
  alternates: { canonical: "/creative" },
};

/** Doesn't exist for visitors until a piece is uploaded in Admin → Creative. */
export default async function CreativePage() {
  const [settings, media] = await Promise.all([getSiteSettings(), getMedia("creative")]);
  if (media.length === 0) notFound();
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
        <MediaGallery items={toGalleryItems(media)} className="mt-10" />
      </section>
    </>
  );
}
