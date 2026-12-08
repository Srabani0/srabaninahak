import type { Metadata } from "next";
import Link from "next/link";

import { ErasedSketch } from "@/components/features/erased-sketch";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

/** Playful 404: the sketch erases itself. */
export default function NotFound() {
  return (
    <main className="bg-dots dark:bg-blueprint grid min-h-dvh place-items-center px-6 py-16 text-center">
      <div className="flex flex-col items-center">
        <ErasedSketch />
        <p className="mt-6 font-hand text-3xl text-accent-ink">oops — someone erased this page</p>
        <h1 className="mt-2 text-display-md font-bold">Nothing to see here (anymore).</h1>
        <p className="mt-3 max-w-md text-muted">The link might be old, or this idea never made it past the sketchbook.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-full border-2 border-fg bg-accent px-6 py-3 font-semibold text-on-accent shadow-ink-sm transition-transform hover:-translate-y-0.5">
            Back to the drawing board
          </Link>
          <Link href="/projects" className="rounded-full border-2 border-fg px-6 py-3 font-semibold hover:bg-fg hover:text-bg">
            See projects
          </Link>
        </div>
      </div>
    </main>
  );
}
