import type { Metadata } from "next";

import { PageHeader } from "@/components/sections/page-header";
import { ProjectsExplorer } from "@/components/sections/projects/projects-explorer";
import { getProjects } from "@/db/queries/content";
import { sectionRobots } from "@/db/queries/sections";

export const revalidate = 3600;
const metadata: Metadata = {
  title: "Projects",
  alternates: { canonical: "/projects" },
  description: "Srabani Nahak’s projects: an e-commerce startup, an AI business dashboard, an HR system, client websites and QA work, each with a full case study.",
  openGraph: { title: "Projects · Srabani Nahak", description: "Case studies of real products: designed, built, tested and shipped." },
};
export const generateMetadata = async (): Promise<Metadata> => ({ ...metadata, robots: await sectionRobots("/projects") });

export default async function ProjectsPage() {
  const projects = await getProjects();
  const cards = projects.map(({ slug, title, summary, category, techStack, coverImageUrl, coverImageAlt, startDate, year }) => ({
    slug,
    title,
    summary,
    category,
    techStack,
    coverImageUrl,
    coverImageAlt,
    startDate,
    year,
  }));

  return (
    <>
      <PageHeader eyebrow="from napkin to production" title="Projects" description="Case studies across design, frontend, backend and QA. Filter by what you care about." />
      <section className="container-page py-16 sm:py-20">
        <ProjectsExplorer projects={cards} />
      </section>
    </>
  );
}
