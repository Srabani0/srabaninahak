import type { Metadata } from "next";

import { PageHeader } from "@/components/sections/page-header";
import { SkillMap } from "@/components/sections/skill-map";
import { getSkillsWithProjects } from "@/db/queries/content";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Skills", alternates: { canonical: "/skills" }, description: "Design, frontend, backend, QA, tools and soft skills — and the projects that used them." };

export default async function SkillsPage() {
  const skills = await getSkillsWithProjects();
  return (
    <>
      <PageHeader index="07" eyebrow="the toolbox" title="Skills" description="Grouped the way I work: design → frontend → backend → QA. Select a skill to see where I've used it." />
      <section className="container-page py-20">
        <SkillMap skills={skills} />
      </section>
    </>
  );
}
