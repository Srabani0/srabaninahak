import type { Section } from "./fields";

/** The site settings form (single row in site_settings). Client-safe. */
export const SETTINGS_SECTIONS: (Section & { id: string })[] = [
  {
    id: "identity",
    title: "Identity & hero",
    description: "The first thing visitors see.",
    fields: [
      { name: "ownerName", label: "Your name", kind: "text", required: true, max: 120 },
      { name: "currentlyStatus", label: "“Currently” chip", kind: "text", max: 160, placeholder: "Building FoundFlow at Nexus Infotech" },
      { name: "heroTitle", label: "Hero headline", kind: "text", max: 200, full: true },
      { name: "heroSubtitle", label: "Hero subtitle", kind: "textarea", rows: 2, max: 400, full: true },
      { name: "heroRoles", label: "Cycling roles", kind: "lines", rows: 4, help: "One per line — they rotate in the hero.", placeholder: "Full-stack developer\nUI/UX designer" },
      {
        name: "photo",
        label: "Profile photo",
        help: "Shown on the About page — and in the hero when no hero photo is set (Admin → Hero photo).",
        kind: "image",
        folder: "site",
        columns: { url: "photoUrl", publicId: "photoPublicId", alt: "photoAlt" },
      },
    ],
  },
  {
    id: "about",
    title: "About",
    description: "The home-page numbers strip has its own page: Admin → Home stats.",
    fields: [
      { name: "aboutShort", label: "Short bio", kind: "textarea", rows: 3, max: 600, full: true, help: "Used on the home page, résumé page and in search results." },
      { name: "aboutLong", label: "Full story", kind: "richtext" },
      { name: "lookingFor", label: "What I’m looking for", kind: "text", max: 200, full: true, help: "Shown in the hero and the recruiter summary." },
      { name: "location", label: "Location", kind: "text", max: 120 },
      {
        name: "availability",
        label: "Availability",
        kind: "select",
        options: [
          { value: "open", label: "Open to opportunities" },
          { value: "limited", label: "Limited availability" },
          { value: "busy", label: "Not available" },
        ],
      },
      { name: "availabilityNote", label: "Availability note", kind: "text", max: 200, full: true, placeholder: "Open to internships from June 2027" },
      {
        name: "education",
        label: "Education",
        kind: "repeater",
        itemLabel: "Education",
        max: 8,
        fields: [
          { name: "institution", label: "Institution", kind: "text", required: true, max: 160 },
          { name: "degree", label: "Degree", kind: "text", required: true, max: 120 },
          { name: "field", label: "Field", kind: "text", max: 120 },
          { name: "start", label: "Start", kind: "text", required: true, max: 20, placeholder: "Jul 2024" },
          { name: "end", label: "End", kind: "text", max: 20, placeholder: "Jul 2028" },
          { name: "current", label: "Currently studying", kind: "boolean" },
          { name: "description", label: "Description", kind: "textarea", max: 400 },
        ],
      },
      {
        name: "timeline",
        label: "Story timeline",
        kind: "repeater",
        itemLabel: "Chapter",
        max: 20,
        fields: [
          { name: "year", label: "Year", kind: "text", required: true, max: 20 },
          { name: "title", label: "Title", kind: "text", required: true, max: 120 },
          { name: "description", label: "Description", kind: "textarea", required: true, max: 500 },
        ],
      },
      {
        name: "whatIDo",
        label: "What I do",
        kind: "repeater",
        itemLabel: "Area",
        max: 4,
        fields: [
          {
            name: "area",
            label: "Area",
            kind: "select",
            options: [
              { value: "design", label: "Design" },
              { value: "frontend", label: "Frontend" },
              { value: "backend", label: "Backend" },
              { value: "qa", label: "QA" },
            ],
          },
          { name: "title", label: "Title", kind: "text", required: true, max: 80 },
          { name: "description", label: "Description", kind: "textarea", required: true, max: 400 },
          { name: "tools", label: "Tools", kind: "tags" },
        ],
      },
      {
        name: "values",
        label: "Values",
        kind: "repeater",
        itemLabel: "Value",
        max: 8,
        fields: [
          { name: "title", label: "Title", kind: "text", required: true, max: 80 },
          { name: "description", label: "Description", kind: "textarea", required: true, max: 300 },
        ],
      },
      { name: "funFacts", label: "Fun facts", kind: "lines", rows: 4, help: "One per line." },
    ],
  },
  {
    id: "contact",
    title: "Contact",
    fields: [
      { name: "email", label: "Public email", kind: "email", required: true, help: "Shown on the site and used as the reply-to for messages." },
      { name: "whatsappNumber", label: "WhatsApp number", kind: "text", max: 20, placeholder: "919876543210", help: "Digits only, with country code (no + or spaces)." },
      { name: "whatsappMessage", label: "WhatsApp prefilled message", kind: "textarea", rows: 2, max: 300, full: true },
      { name: "showWhatsappFab", label: "Show floating WhatsApp button", kind: "boolean" },
      {
        name: "socials",
        label: "Social links",
        help: "Used in the footer, contact page and résumé. Only links you add here show an icon — leave Instagram out to hide it.",
        kind: "repeater",
        itemLabel: "Link",
        max: 12,
        fields: [
          {
            name: "platform",
            label: "Platform",
            kind: "select",
            options: ["linkedin", "github", "instagram", "x", "behance", "dribbble", "youtube", "medium", "website", "other"].map((p) => ({
              value: p,
              label: p === "x" ? "X (Twitter)" : p.charAt(0).toUpperCase() + p.slice(1),
            })),
          },
          { name: "label", label: "Label", kind: "text", required: true, max: 60 },
          { name: "url", label: "URL", kind: "url", required: true },
        ],
      },
    ],
  },
  {
    id: "resume",
    title: "Résumé",
    description: "The PDF behind every “Download résumé” button.",
    fields: [
      {
        name: "resume",
        label: "Résumé PDF",
        kind: "file",
        folder: "site",
        accept: "application/pdf",
        columns: { url: "resumeUrl", publicId: "resumePublicId" },
      },
    ],
  },
  {
    id: "creative",
    title: "Creative (Be Creative)",
    description: "The Creative page only appears in the menus once it has a post below or a photo in the library’s creative section.",
    fields: [
      {
        name: "creativePosts",
        label: "Creative posts",
        kind: "repeater",
        itemLabel: "Post",
        max: 24,
        fields: [
          { name: "image", label: "Image", kind: "image", folder: "creative" },
          { name: "caption", label: "Caption", kind: "text", max: 200 },
          { name: "url", label: "Link (optional)", kind: "url" },
        ],
      },
      {
        name: "creative",
        label: "Creative block",
        kind: "group",
        nullable: true,
        fields: [
          { name: "instagramHandle", label: "Instagram handle", kind: "text", max: 60, placeholder: "@b_creative_0" },
          { name: "instagramUrl", label: "Instagram URL", kind: "url" },
          { name: "tagline", label: "Tagline", kind: "text", max: 160 },
          { name: "description", label: "Description", kind: "textarea", max: 800 },
          { name: "topics", label: "Topics", kind: "tags" },
        ],
      },
    ],
  },
  {
    id: "brand",
    title: "Brand & SEO",
    fields: [
      { name: "accentColor", label: "Accent colour", kind: "color", help: "Buttons, highlights and OG images use it. Text on it is kept dark for contrast.", full: true },
      {
        name: "seo",
        label: "Search & social",
        kind: "group",
        fields: [
          { name: "title", label: "Default title", kind: "text", max: 120 },
          { name: "description", label: "Meta description", kind: "textarea", max: 300 },
          { name: "keywords", label: "Keywords", kind: "tags" },
          { name: "ogImageUrl", label: "Custom OG image URL (optional)", kind: "url" },
        ],
      },
    ],
  },
];
