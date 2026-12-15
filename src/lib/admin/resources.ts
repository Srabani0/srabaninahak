import type { MediaEntity } from "@/db/schema";
import { PROCESS_STAGE_LABELS, PROCESS_STAGES, PROJECT_TYPES } from "@/types/content";

import type { Option, Section } from "./fields";

/**
 * Every admin-managed content type, described once. The generic list, form, validation and
 * server actions are all driven from here — adding a field is a one-line change (plus the column).
 * Client-safe: no server imports.
 */

export type ResourceKey =
  | "projects"
  | "achievements"
  | "experiences"
  | "ventures"
  | "events"
  | "skills"
  | "gallery"
  | "documents"
  | "blog"
  | "testimonials";

export interface ResourceConfig {
  key: ResourceKey;
  label: string;
  singular: string;
  description: string;
  /** Column shown as the row title. */
  titleField: string;
  /** Columns joined with " · " under the title. Date columns are formatted. */
  subtitleFields: string[];
  /** Column holding the thumbnail URL in lists. */
  thumbField?: string;
  /** Public URL base for "View" / preview links; detail pages use `${publicBase}/${slug}`. */
  publicBase: string;
  hasDetailPage: boolean;
  /** "status" (draft/published) or a boolean column used as the visibility toggle. */
  visibility: "status" | "isPublic";
  hasFeatured: boolean;
  /** Manual drag-and-drop order (sort_order). */
  sortable: boolean;
  /** Attached photo gallery (media rows with this entity type). */
  mediaEntity?: MediaEntity;
  mediaLabel?: string;
  /** Supports draft preview through Next.js draft mode. */
  previewable: boolean;
  sections: Section[];
}

/* ───────── Shared option lists ───────── */

export const LEVEL_OPTIONS: Option[] = [
  { value: "college", label: "College" },
  { value: "institution", label: "Institution" },
  { value: "inter_college", label: "Inter-college" },
  { value: "university", label: "University" },
  { value: "district", label: "District" },
  { value: "state", label: "State" },
  { value: "national", label: "National" },
  { value: "international", label: "International" },
];

/** Drives badge strength and ordering: results first, applications under "In progress". */
export const OUTCOME_OPTIONS: Option[] = [
  { value: "winner", label: "Winner" },
  { value: "runner_up", label: "2nd place" },
  { value: "finalist", label: "Finalist / top 5" },
  { value: "selected", label: "Selected" },
  { value: "organizer", label: "Organiser" },
  { value: "participant", label: "Participant" },
  { value: "applicant", label: "Applied (in progress)" },
];

export const EXPERIENCE_TYPE_OPTIONS: Option[] = [
  { value: "full_time", label: "Full-time" },
  { value: "part_time", label: "Part-time" },
  { value: "internship", label: "Internship" },
  { value: "freelance", label: "Freelance" },
  { value: "client", label: "Client project" },
];

export const STAGE_OPTIONS: Option[] = [
  { value: "idea", label: "Idea" },
  { value: "validation", label: "Validation" },
  { value: "prototype", label: "Prototype" },
  { value: "mvp", label: "MVP" },
  { value: "launched", label: "Launched" },
  { value: "paused", label: "Paused" },
];

export const SKILL_CATEGORY_OPTIONS: Option[] = [
  { value: "design", label: "Design" },
  { value: "frontend", label: "Frontend" },
  { value: "backend", label: "Backend" },
  { value: "qa", label: "QA / Testing" },
  { value: "tools", label: "Tools" },
  { value: "soft", label: "Soft skills" },
];

const cover = (folder: string) =>
  ({
    name: "cover",
    label: "Cover image",
    kind: "image",
    folder,
    columns: { url: "coverImageUrl", publicId: "coverPublicId", alt: "coverImageAlt" },
    full: true,
  }) as const;

/* ───────── Resources ───────── */

export const RESOURCES: Record<ResourceKey, ResourceConfig> = {
  projects: {
    key: "projects",
    label: "Projects",
    singular: "Project",
    description: "Case studies shown on /projects and the home page.",
    titleField: "title",
    subtitleFields: ["category", "year"],
    thumbField: "coverImageUrl",
    publicBase: "/projects",
    hasDetailPage: true,
    visibility: "status",
    hasFeatured: true,
    sortable: true,
    mediaEntity: "project",
    mediaLabel: "Case-study screenshots",
    previewable: true,
    sections: [
      {
        title: "Basics",
        fields: [
          { name: "title", label: "Title", kind: "text", required: true, max: 200 },
          { name: "slug", label: "Slug", kind: "slug", from: "title", prefix: "/projects/" },
          { name: "summary", label: "One-liner", kind: "textarea", rows: 2, max: 120, help: "What it is + who it’s for, in 120 characters. Shown on cards and the résumé.", full: true },
          { name: "category", label: "Type", kind: "select", options: PROJECT_TYPES.map((t) => ({ value: t, label: t })), help: "Powers the filter on /projects." },
          { name: "clientContext", label: "Client", kind: "text", max: 200, nullable: true, placeholder: "Client name, or “Personal”" },
          { name: "techStack", label: "Tech stack", kind: "tags", placeholder: "Add a technology…" },
          { name: "role", label: "My role", kind: "text", max: 200, nullable: true },
          { name: "team", label: "Team", kind: "text", max: 200, nullable: true, placeholder: "Solo · 3 people…" },
          { name: "year", label: "Year", kind: "number", min: 2015, max: 2100, nullable: true, help: "Used by the Year filter." },
          { name: "duration", label: "Duration", kind: "text", max: 60, nullable: true, placeholder: "6 weeks" },
          { name: "startDate", label: "Start date", kind: "date", help: "Optional — leave empty to show just the year." },
          { name: "endDate", label: "End date", kind: "date", help: "Leave empty if ongoing." },
          { name: "liveUrl", label: "Live URL", kind: "url", nullable: true },
          { name: "repoUrl", label: "Repository URL", kind: "url", nullable: true },
          { name: "repoPrivate", label: "Private repository", kind: "boolean", description: "Hides the Source button on the public page." },
          cover("projects"),
        ],
      },
      {
        title: "Case study",
        description: "Each section is optional; empty ones are hidden on the public page.",
        fields: [
          { name: "content", label: "Overview", kind: "richtext", help: "Optional intro next to the facts box." },
          { name: "problem", label: "Problem", kind: "richtext" },
          { name: "solution", label: "Solution", kind: "richtext" },
          { name: "features", label: "Key features", kind: "lines", rows: 7, help: "One per line, 4–8 concrete points." },
          { name: "process", label: "Process", kind: "richtext" },
          {
            name: "processStages",
            label: "Process images (sketch → build)",
            kind: "repeater",
            itemLabel: "Stage",
            max: 12,
            fields: [
              { name: "stage", label: "Stage", kind: "select", options: PROCESS_STAGES.map((st) => ({ value: st, label: PROCESS_STAGE_LABELS[st] })) },
              { name: "title", label: "Title", kind: "text", max: 120 },
              { name: "description", label: "Description", kind: "textarea", max: 400 },
              { name: "image", label: "Image", kind: "image", folder: "projects" },
            ],
          },
          { name: "designNotes", label: "Design notes", kind: "lines", rows: 5, help: "One per line: layout, typography, colour, motion, responsiveness." },
          {
            name: "designColors",
            label: "Brand colours",
            kind: "repeater",
            itemLabel: "Colour",
            max: 8,
            fields: [
              { name: "name", label: "Name", kind: "text", required: true, max: 40 },
              { name: "hex", label: "Hex", kind: "text", required: true, max: 9, placeholder: "#5B3DF5" },
            ],
          },
          { name: "designFonts", label: "Fonts", kind: "tags" },
          { name: "build", label: "Build", kind: "richtext" },
          { name: "challenges", label: "Challenges", kind: "lines", rows: 4, help: "One per line: a real technical problem and how it was solved." },
          { name: "results", label: "Outcomes", kind: "richtext" },
          { name: "learnings", label: "What I learned", kind: "richtext" },
          {
            name: "metrics",
            label: "Impact metrics",
            kind: "repeater",
            itemLabel: "Metric",
            max: 6,
            fields: [
              { name: "label", label: "Label", kind: "text", required: true, max: 80 },
              { name: "value", label: "Value", kind: "number" },
              { name: "prefix", label: "Prefix", kind: "text", max: 4 },
              { name: "suffix", label: "Suffix", kind: "text", max: 6 },
            ],
          },
        ],
      },
      {
        title: "Testing & QA",
        description: "For QA projects this becomes the main story: scope → strategy → sample cases → bugs.",
        fields: [
          { name: "qaScope", label: "Scope — flows tested", kind: "lines", rows: 4, help: "One per line." },
          { name: "testing", label: "Test strategy", kind: "richtext" },
          { name: "testCases", label: "Test cases written", kind: "number", min: 0, nullable: true },
          { name: "bugsFound", label: "Bugs reported", kind: "number", min: 0, nullable: true },
          {
            name: "testSamples",
            label: "Sample test cases",
            kind: "repeater",
            itemLabel: "Test case",
            max: 15,
            fields: [
              { name: "area", label: "Area", kind: "text", required: true, max: 80, placeholder: "Sign-up" },
              { name: "result", label: "Result", kind: "select", options: [{ value: "pass", label: "Pass" }, { value: "fail", label: "Fail" }, { value: "blocked", label: "Blocked" }] },
              { name: "testCase", label: "Test case", kind: "textarea", required: true, max: 300 },
              { name: "expected", label: "Expected result", kind: "textarea", required: true, max: 300 },
            ],
          },
          {
            name: "bugSeverity",
            label: "Bugs by severity",
            kind: "repeater",
            itemLabel: "Severity",
            max: 4,
            fields: [
              { name: "severity", label: "Severity", kind: "select", options: ["critical", "high", "medium", "low"].map((v) => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) })) },
              { name: "count", label: "Count", kind: "number", min: 0 },
            ],
          },
          { name: "srsUrl", label: "SRS / test report link", kind: "url", nullable: true },
        ],
      },
      {
        title: "Try it, links & SEO",
        fields: [
          { name: "demoUrl", label: "Demo URL", kind: "url", nullable: true, help: "Leave empty to use the live URL." },
          { name: "demoEmail", label: "Demo login — email", kind: "text", max: 320, nullable: true, help: "Public! Only ever enter a throwaway demo account." },
          { name: "demoPassword", label: "Demo login — password", kind: "text", max: 120, nullable: true },
          {
            name: "links",
            label: "Extra links",
            kind: "repeater",
            itemLabel: "Link",
            max: 6,
            fields: [
              { name: "label", label: "Label", kind: "text", required: true, max: 60, placeholder: "Instagram" },
              { name: "url", label: "URL", kind: "url", required: true },
            ],
          },
          { name: "seoDescription", label: "SEO description", kind: "textarea", rows: 2, max: 155, nullable: true, full: true, help: "Up to 155 characters. Falls back to the one-liner." },
        ],
      },
      {
        title: "Connections",
        fields: [{ name: "skillIds", label: "Skills used", kind: "relation", source: "skills", full: true }],
      },
    ],
  },

  achievements: {
    key: "achievements",
    label: "Achievements",
    singular: "Achievement",
    description: "Awards, competitions and recognitions — powers the constellation.",
    titleField: "title",
    subtitleFields: ["outcome", "level", "organizer", "date"],
    thumbField: "coverImageUrl",
    publicBase: "/achievements",
    hasDetailPage: true,
    visibility: "status",
    hasFeatured: true,
    sortable: true,
    mediaEntity: "achievement",
    mediaLabel: "Photos",
    previewable: true,
    sections: [
      {
        title: "Basics",
        fields: [
          { name: "title", label: "Title", kind: "text", required: true, max: 200 },
          { name: "slug", label: "Slug", kind: "slug", from: "title", prefix: "/achievements/" },
          { name: "date", label: "Date", kind: "date", required: true },
          { name: "organizer", label: "Organizer", kind: "text", max: 200, nullable: true },
          { name: "outcome", label: "Result", kind: "select", options: OUTCOME_OPTIONS, help: "Wins are listed first; “Applied” goes under “In progress”." },
          { name: "level", label: "Level", kind: "select", options: LEVEL_OPTIONS },
          { name: "category", label: "Category", kind: "text", required: true, max: 80, placeholder: "Competition, Hackathon…" },
          { name: "description", label: "Short description", kind: "textarea", rows: 3, max: 500, full: true },
          { name: "content", label: "Full story", kind: "richtext" },
          cover("achievements"),
          {
            name: "certificate",
            label: "Certificate",
            kind: "file",
            folder: "achievements",
            accept: "application/pdf,image/*",
            columns: { url: "certificateUrl", publicId: "certificatePublicId" },
            full: true,
          },
        ],
      },
      {
        title: "Connections",
        fields: [{ name: "projectIds", label: "Related projects", kind: "relation", source: "projects", full: true }],
      },
    ],
  },

  experiences: {
    key: "experiences",
    label: "Experience",
    singular: "Experience",
    description: "Roles on the /experience timeline.",
    titleField: "role",
    subtitleFields: ["company", "startDate"],
    thumbField: "logoUrl",
    publicBase: "/experience",
    hasDetailPage: false,
    visibility: "status",
    hasFeatured: false,
    sortable: true,
    previewable: false,
    sections: [
      {
        title: "Role",
        fields: [
          { name: "role", label: "Role / title", kind: "text", required: true, max: 200 },
          { name: "company", label: "Company", kind: "text", required: true, max: 200 },
          { name: "companyUrl", label: "Company website", kind: "url", nullable: true },
          { name: "type", label: "Type", kind: "select", options: EXPERIENCE_TYPE_OPTIONS },
          { name: "location", label: "Location", kind: "text", max: 120, nullable: true },
          { name: "startDate", label: "Start date", kind: "date", required: true },
          { name: "endDate", label: "End date", kind: "date" },
          { name: "isCurrent", label: "Current role", kind: "boolean", description: "Shows “Present” and ignores the end date." },
          { name: "description", label: "Summary", kind: "textarea", rows: 3, max: 600, full: true },
          { name: "responsibilities", label: "Responsibilities", kind: "lines", help: "One per line.", rows: 5, full: true },
          { name: "tech", label: "Tech used", kind: "tags" },
          { name: "content", label: "More detail", kind: "richtext" },
          {
            name: "logo",
            label: "Company logo",
            kind: "image",
            folder: "experience",
            columns: { url: "logoUrl", publicId: "logoPublicId" },
            help: "Alt text is generated from the company name.",
            full: true,
          },
        ],
      },
    ],
  },

  ventures: {
    key: "ventures",
    label: "Ventures",
    singular: "Venture",
    description: "Startups and product ideas with stage trackers.",
    titleField: "name",
    subtitleFields: ["stage", "tagline"],
    thumbField: "coverImageUrl",
    publicBase: "/ventures",
    hasDetailPage: true,
    visibility: "status",
    hasFeatured: true,
    sortable: true,
    mediaEntity: "venture",
    mediaLabel: "Photos & mockups",
    previewable: true,
    sections: [
      {
        title: "Basics",
        fields: [
          { name: "name", label: "Name", kind: "text", required: true, max: 200 },
          { name: "slug", label: "Slug", kind: "slug", from: "name", prefix: "/ventures/" },
          { name: "tagline", label: "Tagline", kind: "text", max: 300, full: true },
          { name: "stage", label: "Current stage", kind: "select", options: STAGE_OPTIONS, help: "Highlighted on the idea → launched track." },
          { name: "vision", label: "Vision", kind: "textarea", rows: 3, full: true },
          { name: "problem", label: "Problem", kind: "textarea", rows: 3, full: true },
          { name: "solution", label: "Solution", kind: "textarea", rows: 3, full: true },
          { name: "content", label: "Story", kind: "richtext" },
          cover("ventures"),
        ],
      },
      {
        title: "Progress",
        fields: [
          {
            name: "metrics",
            label: "Metrics",
            kind: "repeater",
            itemLabel: "Metric",
            max: 6,
            fields: [
              { name: "label", label: "Label", kind: "text", required: true, max: 80 },
              { name: "value", label: "Value", kind: "number" },
              { name: "prefix", label: "Prefix", kind: "text", max: 4 },
              { name: "suffix", label: "Suffix", kind: "text", max: 6 },
            ],
          },
          {
            name: "milestones",
            label: "Milestones",
            kind: "repeater",
            itemLabel: "Milestone",
            fields: [
              { name: "date", label: "When", kind: "text", required: true, max: 40, placeholder: "2026-03 or Q3 2026" },
              { name: "title", label: "Title", kind: "text", required: true, max: 160 },
              { name: "description", label: "Description", kind: "textarea", max: 400 },
              { name: "done", label: "Done", kind: "boolean" },
            ],
          },
          {
            name: "links",
            label: "Links",
            kind: "repeater",
            itemLabel: "Link",
            max: 8,
            fields: [
              { name: "label", label: "Label", kind: "text", required: true, max: 60 },
              { name: "url", label: "URL", kind: "url", required: true },
            ],
          },
        ],
      },
    ],
  },

  events: {
    key: "events",
    label: "Leadership",
    singular: "Event",
    description: "Events organised and teams led.",
    titleField: "name",
    subtitleFields: ["role", "date"],
    thumbField: "coverImageUrl",
    publicBase: "/leadership",
    hasDetailPage: true,
    visibility: "status",
    hasFeatured: true,
    sortable: true,
    mediaEntity: "event",
    mediaLabel: "Event photos",
    previewable: true,
    sections: [
      {
        title: "Basics",
        fields: [
          { name: "name", label: "Event / initiative", kind: "text", required: true, max: 200 },
          { name: "slug", label: "Slug", kind: "slug", from: "name", prefix: "/leadership/" },
          { name: "role", label: "My role", kind: "text", required: true, max: 200 },
          { name: "date", label: "Date", kind: "date", required: true },
          { name: "location", label: "Location", kind: "text", max: 200, nullable: true },
          { name: "description", label: "Summary", kind: "textarea", rows: 3, max: 600, full: true },
          { name: "content", label: "Story", kind: "richtext" },
          cover("leadership"),
        ],
      },
    ],
  },

  skills: {
    key: "skills",
    label: "Skills",
    singular: "Skill",
    description: "The skill map. Link skills to projects from the project editor.",
    titleField: "name",
    subtitleFields: ["category", "proficiency"],
    publicBase: "/skills",
    hasDetailPage: false,
    visibility: "status",
    hasFeatured: true,
    sortable: true,
    previewable: false,
    sections: [
      {
        title: "Skill",
        fields: [
          { name: "name", label: "Name", kind: "text", required: true, max: 120 },
          { name: "category", label: "Category", kind: "select", options: SKILL_CATEGORY_OPTIONS },
          { name: "proficiency", label: "Proficiency (1–5)", kind: "number", min: 1, max: 5 },
          { name: "icon", label: "Icon key", kind: "text", max: 80, nullable: true, help: "Optional — a short keyword such as “figma” or “react”." },
        ],
      },
    ],
  },

  gallery: {
    key: "gallery",
    label: "Gallery",
    singular: "Album",
    description: "Photo albums on /gallery.",
    titleField: "title",
    subtitleFields: ["eventDate"],
    thumbField: "coverImageUrl",
    publicBase: "/gallery",
    hasDetailPage: false,
    visibility: "status",
    hasFeatured: true,
    sortable: true,
    mediaEntity: "gallery_album",
    mediaLabel: "Photos",
    previewable: false,
    sections: [
      {
        title: "Album",
        fields: [
          { name: "title", label: "Title", kind: "text", required: true, max: 200 },
          { name: "slug", label: "Slug", kind: "slug", from: "title", prefix: "/gallery#" },
          { name: "eventDate", label: "Date", kind: "date" },
          { name: "description", label: "Description", kind: "textarea", rows: 3, full: true },
          cover("gallery"),
        ],
      },
    ],
  },

  documents: {
    key: "documents",
    label: "Documents",
    singular: "Document",
    description: "Certificates and letters on /documents.",
    titleField: "title",
    subtitleFields: ["category", "issuedBy", "issuedDate"],
    publicBase: "/documents",
    hasDetailPage: false,
    visibility: "isPublic",
    hasFeatured: false,
    sortable: true,
    previewable: false,
    sections: [
      {
        title: "Document",
        fields: [
          { name: "title", label: "Title", kind: "text", required: true, max: 200 },
          { name: "category", label: "Category", kind: "text", required: true, max: 80, placeholder: "Certificate, Letter, Report…" },
          { name: "issuedBy", label: "Issued by", kind: "text", max: 200, nullable: true },
          { name: "issuedDate", label: "Issued on", kind: "date" },
          { name: "description", label: "Description", kind: "textarea", rows: 3, nullable: true, full: true },
          {
            name: "file",
            label: "File",
            kind: "file",
            folder: "documents",
            accept: "application/pdf,image/*",
            columns: { url: "fileUrl", publicId: "publicId", format: "format" },
            required: true,
            full: true,
          },
        ],
      },
    ],
  },

  blog: {
    key: "blog",
    label: "Blog",
    singular: "Post",
    description: "Notes and articles on /blog.",
    titleField: "title",
    subtitleFields: ["publishedAt", "readingMinutes"],
    thumbField: "coverImageUrl",
    publicBase: "/blog",
    hasDetailPage: true,
    visibility: "status",
    hasFeatured: true,
    sortable: false,
    mediaEntity: "blog_post",
    mediaLabel: "Extra images",
    previewable: true,
    sections: [
      {
        title: "Post",
        fields: [
          { name: "title", label: "Title", kind: "text", required: true, max: 200 },
          { name: "slug", label: "Slug", kind: "slug", from: "title", prefix: "/blog/" },
          { name: "excerpt", label: "Excerpt", kind: "textarea", rows: 3, max: 400, full: true },
          { name: "tags", label: "Tags", kind: "tags", full: true },
          { name: "content", label: "Body", kind: "richtext", placeholder: "Start writing…" },
          cover("blog"),
        ],
      },
    ],
  },

  testimonials: {
    key: "testimonials",
    label: "Testimonials",
    singular: "Testimonial",
    description: "Kind words shown in the home marquee.",
    titleField: "name",
    subtitleFields: ["role", "company"],
    thumbField: "avatarUrl",
    publicBase: "/",
    hasDetailPage: false,
    visibility: "status",
    hasFeatured: true,
    sortable: true,
    previewable: false,
    sections: [
      {
        title: "Testimonial",
        fields: [
          { name: "name", label: "Name", kind: "text", required: true, max: 120 },
          { name: "role", label: "Role", kind: "text", max: 120, nullable: true },
          { name: "company", label: "Organisation", kind: "text", max: 120, nullable: true },
          { name: "linkedinUrl", label: "LinkedIn profile", kind: "url", nullable: true },
          { name: "quote", label: "Quote", kind: "textarea", required: true, rows: 4, max: 800, full: true },
          {
            name: "avatar",
            label: "Photo",
            kind: "image",
            folder: "testimonials",
            columns: { url: "avatarUrl", publicId: "avatarPublicId" },
            help: "Alt text is generated from the name.",
            full: true,
          },
        ],
      },
    ],
  },
};

export const RESOURCE_KEYS = Object.keys(RESOURCES) as ResourceKey[];

export function isResourceKey(value: string): value is ResourceKey {
  return value in RESOURCES;
}

/** Public URL for an item (detail page when there is one, else the listing). */
export function publicUrl(config: ResourceConfig, slug?: string | null): string {
  if (config.key === "gallery" && slug) return `/gallery#${slug}`;
  return config.hasDetailPage && slug ? `${config.publicBase}/${slug}` : config.publicBase;
}
