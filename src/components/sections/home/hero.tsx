import { ArrowDown, ArrowRight } from "lucide-react";
import Link from "next/link";

import { SketchArrow, SketchCircle, SketchSpark } from "@/components/animations/draw-svg";
import { Magnetic } from "@/components/animations/magnetic";
import { Reveal } from "@/components/animations/reveal";
import { SplitText } from "@/components/animations/split-text";
import { buttonVariants } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import type { PublicSettings } from "@/db/queries/settings";
import { cn } from "@/lib/utils";
import type { HeroPhotoPosition } from "@/types/content";
import { RoleCycler } from "./role-cycler";

const POSITION_CLASS: Record<HeroPhotoPosition, string> = {
  top: "object-top",
  center: "object-center",
  bottom: "object-bottom",
};

/** The hero photo set in Admin → Hero photo, else the profile photo from Settings. */
export function heroPhoto(settings: Pick<PublicSettings, "heroPhotoUrl" | "heroPhotoAlt" | "heroPhotoPosition" | "photoUrl" | "photoAlt">) {
  if (settings.heroPhotoUrl) return { url: settings.heroPhotoUrl, alt: settings.heroPhotoAlt ?? "", position: settings.heroPhotoPosition };
  return { url: settings.photoUrl ?? "", alt: settings.photoAlt ?? "", position: "center" as HeroPhotoPosition };
}

export function Hero({ settings }: { settings: PublicSettings }) {
  const firstName = settings.ownerName.split(" ")[0] ?? settings.ownerName;
  const photo = heroPhoto(settings);

  return (
    <section className="bg-dots dark:bg-blueprint relative overflow-hidden border-b border-line">
      <div className="container-page grid min-h-[calc(100svh-4rem)] items-center gap-12 py-16 lg:grid-cols-[1.35fr_1fr] lg:py-20">
        <div>
          {settings.currentlyStatus && (
            <Reveal immediate>
              <p className="inline-flex max-w-full items-center gap-2.5 rounded-full border-2 border-fg bg-surface px-3.5 py-1.5 font-mono text-xs shadow-ink-sm">
                <span className="relative flex size-2.5" aria-hidden>
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal opacity-60 motion-reduce:hidden" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-teal" />
                </span>
                <span className="truncate">
                  <span className="text-muted">Currently:</span> {settings.currentlyStatus}
                </span>
              </p>
            </Reveal>
          )}

          <p className="mt-10 font-hand text-3xl text-accent-ink">hi, I&apos;m</p>
          <h1 className="text-display-xl font-bold">
            <SplitText text={firstName} by="char" immediate delay={0.15} />
            <span aria-hidden className="text-accent">.</span>
          </h1>

          <p className="mt-6 font-display text-[clamp(1.6rem,3.4vw,2.75rem)] font-semibold leading-tight">
            I&apos;m a <RoleCycler roles={settings.heroRoles} />
          </p>

          <Reveal immediate delay={0.5} as="p" className="mt-6 max-w-xl text-lg text-muted">
            {settings.heroTitle} {settings.heroSubtitle}
          </Reveal>

          <Reveal immediate delay={0.7} className="mt-10 flex flex-wrap items-center gap-4">
            <Magnetic>
              <Link href="/projects" data-cursor="Open" className={buttonVariants({ size: "lg" })}>
                See my work <ArrowRight aria-hidden />
              </Link>
            </Magnetic>
            <Magnetic strength={0.25}>
              <Link href="/contact" className={buttonVariants({ size: "lg", variant: "outline" })}>
                Say hello
              </Link>
            </Magnetic>
          </Reveal>
        </div>

        {/* Polaroid portrait with sketch annotations. */}
        <Reveal immediate delay={0.4} y={40} className="relative mx-auto w-full max-w-sm lg:max-w-md">
          <div className="polaroid tape relative rotate-[2.5deg] rounded-sm">
            <div className="relative aspect-[4/5] overflow-hidden bg-paper">
              {photo.url && (
                <SmartImage src={photo.url} alt={photo.alt || `Portrait of ${settings.ownerName}`} fill priority sizes="(min-width: 1024px) 28rem, 80vw" className={cn("object-cover", POSITION_CLASS[photo.position])} />
              )}
            </div>
            <p className="absolute inset-x-0 bottom-3 text-center font-hand text-2xl text-ink">{settings.location || "hello there"}</p>
          </div>
          <div aria-hidden className="absolute -left-10 -top-10 hidden sm:block">
            <SketchSpark immediate delay={1.4} className="size-12" />
          </div>
          <div aria-hidden className="absolute -bottom-14 -left-16 hidden items-end gap-1 lg:flex">
            <SketchArrow immediate delay={1.6} className="-scale-x-100 rotate-[200deg]" />
            <span className="relative mb-6 font-hand text-2xl text-accent-ink">
              that&apos;s me
              <SketchCircle immediate delay={2} className="-inset-x-2 -inset-y-1" />
            </span>
          </div>
        </Reveal>
      </div>

      <a href="#after-hero" className={cn("no-print absolute bottom-6 left-1/2 hidden -translate-x-1/2 items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-muted hover:text-fg md:flex")}>
        scroll <ArrowDown className="size-3.5 animate-bounce motion-reduce:animate-none" aria-hidden />
      </a>
    </section>
  );
}
