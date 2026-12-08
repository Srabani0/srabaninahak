import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { Chip } from "@/components/ui/chip";
import { SmartImage } from "@/components/ui/smart-image";
import type { Project } from "@/db/schema";
import { cn } from "@/lib/utils";

export type ProjectCardData = Pick<Project, "slug" | "title" | "summary" | "category" | "techStack" | "coverImageUrl" | "coverImageAlt" | "startDate">;

interface ProjectCardProps {
  project: ProjectCardData;
  size?: "lg" | "md";
  priority?: boolean;
  className?: string;
}

export function ProjectCard({ project, size = "md", priority, className }: ProjectCardProps) {
  const year = project.startDate?.slice(0, 4);
  return (
    <Link
      href={`/projects/${project.slug}`}
      data-cursor="View"
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border-2 border-fg bg-surface shadow-ink transition-[transform,box-shadow] duration-300 ease-out-expo hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-ink-lg",
        className,
      )}
    >
      <div className={cn("relative overflow-hidden border-b-2 border-fg", size === "lg" ? "aspect-[16/10]" : "aspect-[4/3]")}>
        {project.coverImageUrl ? (
          <SmartImage
            src={project.coverImageUrl}
            alt={project.coverImageAlt ?? ""}
            fill
            priority={priority}
            sizes={size === "lg" ? "(min-width: 1024px) 60vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
            className="object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.04]"
          />
        ) : (
          <div className="bg-dots h-full w-full" />
        )}
        <span className="absolute right-4 top-4 grid size-11 place-items-center rounded-full border-2 border-fg bg-bg opacity-0 transition-all duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
          <ArrowUpRight className="size-5" aria-hidden />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          <span>{project.category}</span>
          {year && <span>{year}</span>}
        </div>
        <h3 className={cn("mt-3 font-bold", size === "lg" ? "text-3xl sm:text-4xl" : "text-2xl")}>{project.title}</h3>
        <p className="mt-2 line-clamp-3 text-muted">{project.summary}</p>
        {project.techStack.length > 0 && (
          <ul className="mt-auto flex flex-wrap gap-1.5 pt-5" aria-label="Tech stack">
            {project.techStack.slice(0, 4).map((t) => (
              <li key={t}>
                <Chip>{t}</Chip>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Link>
  );
}
