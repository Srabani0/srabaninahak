"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Button, buttonVariants } from "@/components/ui/button";

export default function PublicError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="bg-dots grid min-h-[70vh] place-items-center px-6 text-center">
      <div>
        <p className="font-hand text-3xl text-accent-ink">the pencil snapped</p>
        <h1 className="mt-2 text-display-md font-bold">Something went wrong.</h1>
        <p className="mx-auto mt-4 max-w-md text-muted">It&apos;s not you — this page failed to load. Try again, or head back home.</p>
        {error.digest && <p className="mt-2 font-mono text-xs text-muted">ref: {error.digest}</p>}
        <div className="mt-8 flex justify-center gap-3">
          <Button onClick={reset}>Try again</Button>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            Go home
          </Link>
        </div>
      </div>
    </section>
  );
}
