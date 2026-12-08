import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";

import { SketchCircle } from "@/components/animations/draw-svg";
import { Magnetic } from "@/components/animations/magnetic";
import { Reveal } from "@/components/animations/reveal";
import { SocialIcon } from "@/components/layout/social-icon";
import { toGalleryItems } from "@/components/content/gallery-items";
import { MediaGallery } from "@/components/content/media-gallery";
import { EmptyState, PageHeader } from "@/components/sections/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { getMedia } from "@/db/queries/content";
import { getSiteSettings } from "@/db/queries/settings";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Creative", alternates: { canonical: "/creative" }, description: "Be Creative — a page about creativity, critical thinking and monetizing creative skills." };

export default async function CreativePage() {
  const [settings, media] = await Promise.all([getSiteSettings(), getMedia("creative")]);
  const c = settings?.creative;

  return (
    <>
      <PageHeader index="08" eyebrow="beyond code" title="Creative" description="Where I think out loud about creativity, critical thinking and turning creative skills into income." />

      {c ? (
        <section className="container-page py-20">
          <Reveal>
            <div className="grid items-center gap-10 overflow-hidden rounded-[2.5rem] border-2 border-fg bg-gradient-to-br from-[#fde68a] via-[#fdba74] to-[#f9a8d4] p-8 text-ink shadow-ink-lg sm:p-14 lg:grid-cols-[1.4fr_1fr]">
              <div>
                <p className="font-mono text-sm font-semibold">{c.instagramHandle}</p>
                <h2 className="mt-3 text-display-lg font-bold">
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
                <Magnetic className="mt-10">
                  <a href={c.instagramUrl} target="_blank" rel="noopener noreferrer" data-cursor="Open" className={buttonVariants({ variant: "ink", size: "lg" })}>
                    <SocialIcon platform="instagram" className="size-4" /> Follow on Instagram <ArrowUpRight aria-hidden />
                  </a>
                </Magnetic>
              </div>
              <div aria-hidden className="mx-auto grid aspect-square w-full max-w-xs place-items-center rounded-[2rem] border-2 border-ink bg-white/50 rotate-3">
                <SocialIcon platform="instagram" className="size-24" />
              </div>
            </div>
          </Reveal>
        </section>
      ) : null}

      <section className="container-page pb-12" aria-labelledby="work">
        <h2 id="work" className="text-display-md font-bold">
          Creative work
        </h2>
        <p className="mt-2 text-muted">Posts, designs and content pieces.</p>
        <div className="mt-10">
          {media.length > 0 ? <MediaGallery items={toGalleryItems(media)} /> : <EmptyState title="sketchbook's empty" message="Creative pieces will appear here." />}
        </div>
      </section>
    </>
  );
}
