import { SmartImage } from "@/components/ui/smart-image";
import type { Testimonial } from "@/db/schema";

/** Infinite CSS marquee (pauses on hover/focus; static, scrollable row when motion is off). */
export function TestimonialsMarquee({ items }: { items: Testimonial[] }) {
  if (items.length === 0) return null;
  // Duplicate the list so the -50% translate loops seamlessly; the copy is hidden from AT.
  const loop = [...items, ...items];
  return (
    <div className="marquee relative overflow-hidden py-4 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]" style={{ "--marquee-duration": `${items.length * 14}s` } as React.CSSProperties}>
      <ul className="marquee-track gap-6 pr-6">
        {loop.map((t, i) => (
          <li key={`${t.id}-${i}`} aria-hidden={i >= items.length || undefined} className="w-[min(85vw,26rem)] shrink-0">
            <figure className="flex h-full flex-col rounded-3xl border-2 border-fg bg-surface p-7 shadow-ink-sm">
              <span aria-hidden className="font-display text-5xl leading-none text-accent">&ldquo;</span>
              <blockquote className="mt-2 flex-1 text-lg leading-relaxed">{t.quote}</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                {t.avatarUrl && (
                  <span className="relative size-11 overflow-hidden rounded-full border-2 border-fg">
                    <SmartImage src={t.avatarUrl} alt="" fill sizes="44px" className="object-cover" />
                  </span>
                )}
                <span>
                  {t.linkedinUrl ? (
                    <a href={t.linkedinUrl} target="_blank" rel="noopener noreferrer" tabIndex={i >= items.length ? -1 : undefined} className="block font-semibold underline decoration-accent decoration-2 underline-offset-4">
                      {t.name}
                    </a>
                  ) : (
                    <span className="block font-semibold">{t.name}</span>
                  )}
                  <span className="block text-sm text-muted">{[t.role, t.company].filter(Boolean).join(" · ")}</span>
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </div>
  );
}
