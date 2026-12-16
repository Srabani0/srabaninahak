import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DocumentsBrowser } from "@/components/sections/documents-browser";
import { PageHeader } from "@/components/sections/page-header";
import { getPublicDocuments } from "@/db/queries/content";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Documents", alternates: { canonical: "/documents" }, description: "Certificates and documents — preview inline or download." };

/** Doesn't exist for visitors until a public document is uploaded in Admin → Documents. */
export default async function DocumentsPage() {
  const docs = await getPublicDocuments();
  if (docs.length === 0) notFound();
  return (
    <>
      <PageHeader eyebrow="paper trail" title="Documents" description="Certificates and documents. Preview inline or download." />
      <section className="container-page py-16">
        <DocumentsBrowser
          documents={docs.map(({ id, title, category, description, fileUrl, format, issuedBy, issuedDate }) => ({ id, title, category, description, fileUrl, format, issuedBy, issuedDate }))}
        />
      </section>
    </>
  );
}
