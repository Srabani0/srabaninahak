import type { Metadata } from "next";

import { PageHeader } from "@/components/sections/page-header";
import { ProjectsExplorer } from "@/components/sections/projects/projects-explorer";
import { getProjects } from "@/db/queries/content";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Projects",
  alternates: { canonical: "/projects" },
  description: "Case studies from design to QA — every project starts as a sketch.",
};

export default async function ProjectsPage() {
  const projects = await getProjects();
  const cards = projects.map(({ slug, title, summary, category, techStack, coverImageUrl, coverImageAlt, startDate }) => ({
    slug,
    title,
    summary,
    category,
    techStack,
    coverImageUrl,
    coverImageAlt,
    startDate,
  }));

  return (
    <>
      <PageHeader index="02" eyebrow="from napkin to production" title="Projects" description="Case studies across design, frontend, backend and QA. Filter by what you care about." />
      <section className="container-page py-16 sm:py-20">
        <ProjectsExplorer projects={cards} />
      </section>
    </>
  );
}
