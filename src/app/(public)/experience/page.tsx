import type { Metadata } from "next";

import { Reveal } from "@/components/animations/reveal";
import { CertificateList } from "@/components/sections/certificate-list";
import { EmptyState, PageHeader } from "@/components/sections/page-header";
import { Chip } from "@/components/ui/chip";
import { SmartImage } from "@/components/ui/smart-image";
import type { Experience } from "@/db/schema";
import { getExperiences, getMedia } from "@/db/queries/content";
import { sectionRobots } from "@/db/queries/sections";
import { formatMonthYear } from "@/lib/utils";

export const revalidate = 3600;
const metadata: Metadata = { title: "Experience", alternates: { canonical: "/experience" }, description: "Roles at Nexus Infotech and client work — responsibilities, deliverables and tech." };
export const generateMetadata = async (): Promise<Metadata> => ({ ...metadata, robots: await sectionRobots("/experience") });

const typeLabel: Record<Experience["type"], string> = {
  full_time: "Full-time",
  part_time: "Part-time",
  internship: "Internship",
  freelance: "Freelance",
  client: "Client work",
};

export default async function ExperiencePage() {
  const [experiences, certificates] = await Promise.all([getExperiences(), getMedia("experience")]);
  return (
    <>
      <PageHeader eyebrow="where I've shipped" title="Experience" description="Client and internal projects — from SRS documents to tested deliverables." />
      <section className="container-page py-20">
        {experiences.length === 0 && <EmptyState title="blank page" message="Experience entries will appear here." />}
        <ol className="relative space-y-10 border-l-2 border-dashed border-fg/30 pl-6 sm:pl-12">
          {experiences.map((e, i) => (
            <Reveal as="li" key={e.id} delay={i * 0.06} className="relative">
              <span aria-hidden className="absolute -left-[33px] top-8 size-4 rounded-full border-[3px] border-fg bg-accent sm:-left-[57px]" />
              <article className="rounded-3xl border-2 border-fg bg-surface p-7 shadow-ink sm:p-9">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    {e.logoUrl && (
                      <span className="relative size-14 overflow-hidden rounded-2xl border-2 border-fg bg-bg">
                        <SmartImage src={e.logoUrl} alt={`${e.company} logo`} fill sizes="56px" className="object-cover" />
                      </span>
                    )}
                    <div>
                      <h2 className="text-2xl font-bold sm:text-3xl">{e.role}</h2>
                      <p className="font-medium text-muted">
                        {e.companyUrl ? (
                          <a href={e.companyUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-accent decoration-2 underline-offset-4">
                            {e.company}
                          </a>
                        ) : (
                          e.company
                        )}
                        {e.location && ` · ${e.location}`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm">
                      {formatMonthYear(e.startDate)} – {e.isCurrent ? "Present" : formatMonthYear(e.endDate)}
                    </p>
                    <Chip tone={e.isCurrent ? "teal" : "default"} className="mt-2">
                      {e.isCurrent ? "current · " : ""}
                      {typeLabel[e.type]}
                    </Chip>
                  </div>
                </div>
                <p className="mt-6 text-lg">{e.description}</p>
                {e.responsibilities.length > 0 && (
                  <ul className="prose-sketch mt-5 list-disc space-y-1 pl-5 marker:text-accent">
                    {e.responsibilities.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                )}
                {e.tech.length > 0 && (
                  <ul className="mt-6 flex flex-wrap gap-1.5" aria-label="Tech used">
                    {e.tech.map((t) => (
                      <li key={t}>
                        <Chip>{t}</Chip>
                      </li>
                    ))}
                  </ul>
                )}
                <CertificateList
                  items={certificates.filter((c) => c.entityId === e.id).map(({ id, url, altText, caption, format }) => ({ id, url, title: altText, caption, format }))}
                />
              </article>
            </Reveal>
          ))}
        </ol>
      </section>
    </>
  );
}
