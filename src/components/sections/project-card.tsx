import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Chip } from "@/components/ui/chip";
import { SmartImage } from "@/components/ui/smart-image";
import type { Project } from "@/db/schema";
import { cn } from "@/lib/utils";

export type ProjectCardData = Pick<Project, "slug" | "title" | "summary" | "category" | "techStack" | "coverImageUrl" | "coverImageAlt" | "startDate" | "year">;

export const projectYear = (p: Pick<Project, "year" | "startDate">): string => (p.year ? String(p.year) : (p.startDate?.slice(0, 4) ?? ""));

interface ProjectCardProps {
  project: ProjectCardData;
  /** Image beside the text from lg up — used to fill a full-width row. */
  wide?: boolean;
  priority?: boolean;
  className?: string;
}

/**
 * Screenshot (16:10), type + year, title, one-liner, up to four stack tags, "Case study →".
 * The link wraps only the title and is stretched over the card, so its accessible name is the
 * title alone rather than the title glued to the image's alt text.
 */
export function ProjectCard({ project, wide, priority, className }: ProjectCardProps) {
  const year = projectYear(project);
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border-2 border-fg bg-surface shadow-ink transition-[transform,box-shadow] duration-300 ease-out-expo hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-ink-lg",
        wide && "lg:grid lg:grid-cols-2",
        className,
      )}
    >
      <div className={cn("relative aspect-[16/10] overflow-hidden border-b-2 border-fg", wide && "lg:border-b-0 lg:border-r-2")}>
        {project.coverImageUrl ? (
          <SmartImage
            src={project.coverImageUrl}
            alt={project.coverImageAlt || `${project.title} screenshot`}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 45vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover object-left-top transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]"
          />
        ) : (
          <div className="bg-dots grid h-full place-items-center px-6 text-center font-hand text-3xl text-muted" aria-hidden>
            {project.title}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="flex items-center justify-between gap-3 font-mono text-xs uppercase tracking-[0.14em] text-muted">
          <span>{project.category}</span>
          {year && <span>{year}</span>}
        </p>
        <h3 className="mt-3 text-2xl font-bold">
          <Link href={`/projects/${project.slug}`} data-cursor="View" className="after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none focus-visible:after:outline-[2.5px] focus-visible:after:outline-dashed focus-visible:after:-outline-offset-4 focus-visible:after:outline-accent">
            {project.title}
          </Link>
        </h3>
        {project.summary && <p className="mt-2 text-muted">{project.summary}</p>}
        <div className="mt-auto pt-5">
          {project.techStack.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label="Tech stack">
              {project.techStack.slice(0, 4).map((t) => (
                <li key={t}>
                  <Chip>{t}</Chip>
                </li>
              ))}
            </ul>
          )}
          <p aria-hidden className="mt-5 inline-flex items-center gap-2 font-semibold">
            Case study <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </p>
        </div>
      </div>
    </article>
  );
}
