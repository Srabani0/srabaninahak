import Link from "next/link";

import type { SiteSettings } from "@/db/schema";
import type { NavItem } from "@/lib/site";
import { formatDate } from "@/lib/utils";
import { SocialIcon } from "./social-icon";

interface FooterProps {
  /** Only sections that have real content (see getNavigation). */
  main: NavItem[];
  more: NavItem[];
  settings: Pick<SiteSettings, "ownerName" | "email" | "socials" | "availabilityNote">;
  lastUpdated: string | null;
}

export function Footer({ settings, lastUpdated, main, more }: FooterProps) {
  // Follows the content, so a cached page can't disagree with the visitor's clock.
  const year = new Date(lastUpdated ?? Date.now()).getFullYear();
  return (
    <footer className="mt-32 border-t border-line">
      <div className="container-page grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-hand text-2xl text-accent-ink">got an idea on a napkin?</p>
          <p className="mt-2 max-w-sm font-display text-3xl font-semibold leading-tight">
            Let&apos;s turn it into something real.
          </p>
          <a
            href={`mailto:${settings.email}`}
            className="mt-6 inline-block border-b-2 border-accent pb-0.5 font-medium transition-colors hover:text-accent-ink"
          >
            {settings.email}
          </a>
          {settings.socials.length > 0 && (
            <ul className="mt-6 flex gap-2" aria-label="Social links">
              {settings.socials.map((s) => (
                <li key={s.url}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="grid size-10 place-items-center rounded-full border border-line transition-colors hover:border-fg hover:bg-fg hover:text-bg"
                  >
                    <SocialIcon platform={s.platform} className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <nav aria-label="Footer — main">
          <p className="font-mono text-xs uppercase tracking-widest text-muted">Explore</p>
          <ul className="mt-4 space-y-2">
            {main.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm hover:text-accent-ink">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Footer — more">
          <p className="font-mono text-xs uppercase tracking-widest text-muted">More</p>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
            {more.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm hover:text-accent-ink">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="container-page flex flex-col gap-2 border-t border-line pb-20 pt-6 sm:py-6 sm:pr-24 font-mono text-xs text-muted sm:flex-row sm:justify-between">
        <p>
          © {year} {settings.ownerName}. Sketched, then coded.
        </p>
        {lastUpdated && <p>Last updated {formatDate(lastUpdated)}</p>}
      </div>
    </footer>
  );
}
