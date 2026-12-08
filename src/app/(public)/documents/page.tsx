import type { Metadata } from "next";

import { DocumentsBrowser } from "@/components/sections/documents-browser";
import { EmptyState, PageHeader } from "@/components/sections/page-header";
import { getPublicDocuments } from "@/db/queries/content";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Documents", alternates: { canonical: "/documents" }, description: "Certificates and documents — preview inline or download." };

export default async function DocumentsPage() {
  const docs = await getPublicDocuments();
  return (
    <>
      <PageHeader index="10" eyebrow="paper trail" title="Documents" description="Certificates and documents. Preview inline or download." />
      <section className="container-page py-16">
        {docs.length === 0 ? (
          <EmptyState title="no documents yet" message="Certificates will appear here." />
        ) : (
          <DocumentsBrowser
            documents={docs.map(({ id, title, category, description, fileUrl, format, issuedBy, issuedDate }) => ({ id, title, category, description, fileUrl, format, issuedBy, issuedDate }))}
          />
        )}
      </section>
    </>
  );
}
