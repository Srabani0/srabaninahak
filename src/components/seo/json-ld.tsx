import type { PublicSettings } from "@/db/queries/settings";
import type { Experience } from "@/db/schema";
import { siteUrl } from "@/lib/site";
import { SITE_DEFAULTS } from "@/lib/site-config";

/** Serialises JSON-LD safely inside a <script> (escapes "<" so content can't close the tag). */
function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/** schema.org Person + WebSite for the home page. */
export function PersonJsonLd({ settings: s, experiences, skills }: { settings: PublicSettings; experiences: Experience[]; skills: string[] }) {
  const current = experiences.find((e) => e.isCurrent && e.type !== "client");
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          name: s.ownerName,
          url: siteUrl,
          image: (s.photoUrl ?? s.heroPhotoUrl) ? new URL((s.photoUrl ?? s.heroPhotoUrl)!, siteUrl).toString() : undefined,
          jobTitle: SITE_DEFAULTS.headline,
          description: s.aboutShort,
          email: s.email ? `mailto:${s.email}` : undefined,
          address: s.location ? { "@type": "PostalAddress", addressLocality: s.location } : undefined,
          worksFor: current ? { "@type": "Organization", name: current.company, url: current.companyUrl ?? undefined } : undefined,
          alumniOf: s.education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.institution })),
          knowsAbout: skills,
          sameAs: s.socials.map((so) => so.url).filter((u) => /^https?:\/\//.test(u) && !u.includes("[")),
        }}
      />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: s.seo.title || s.ownerName, url: siteUrl }} />
    </>
  );
}

export function ArticleJsonLd({ title, description, url, datePublished, image, author }: { title: string; description: string; url: string; datePublished?: string; image?: string | null; author: string }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: title,
        description,
        url,
        datePublished,
        image: image ? new URL(image, siteUrl).toString() : undefined,
        author: { "@type": "Person", name: author, url: siteUrl },
      }}
    />
  );
}
