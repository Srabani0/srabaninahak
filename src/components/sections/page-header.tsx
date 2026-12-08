import { SketchUnderline } from "@/components/animations/draw-svg";
import { Reveal } from "@/components/animations/reveal";
import { SplitText } from "@/components/animations/split-text";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  /** Handwritten kicker above the title. */
  eyebrow: string;
  title: string;
  description?: string;
  /** Index label shown in mono, e.g. "03". */
  index?: string;
  children?: React.ReactNode;
  className?: string;
}

export function PageHeader({ eyebrow, title, description, index, children, className }: PageHeaderProps) {
  return (
    <header className={cn("bg-dots dark:bg-blueprint border-b border-line", className)}>
      <div className="container-page pb-14 pt-16 sm:pb-20 sm:pt-24">
        <div className="flex items-center gap-3">
          {index && <span className="font-mono text-xs text-muted">{index}</span>}
          <span className="relative font-hand text-2xl text-accent-ink">
            {eyebrow}
            <SketchUnderline immediate delay={0.6} className="-bottom-1 h-2" />
          </span>
        </div>
        <SplitText as="h1" immediate text={title} className="mt-4 block max-w-5xl text-display-lg font-bold" />
        {description && (
          <Reveal immediate delay={0.35} as="p" className="mt-6 max-w-2xl text-lg text-muted">
            {description}
          </Reveal>
        )}
        {children && (
          <Reveal immediate delay={0.5} className="mt-8">
            {children}
          </Reveal>
        )}
      </div>
    </header>
  );
}

export function SectionHeading({ eyebrow, title, className, children }: { eyebrow?: string; title: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && <p className="font-hand text-2xl text-accent-ink">{eyebrow}</p>}
        <SplitText as="h2" text={title} className="block text-display-md font-bold" />
      </div>
      {children}
    </div>
  );
}

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-line p-12 text-center">
      <p className="font-hand text-3xl text-accent-ink">{title}</p>
      <p className="mt-2 text-muted">{message}</p>
    </div>
  );
}
