import { config } from "dotenv";
config({ path: ".env.local", quiet: true });
const { neon } = await import("@neondatabase/serverless");
const { SITE_DEFAULTS: D } = await import("./src/lib/site-config");
const sql = neon(process.env.DATABASE_URL!);

const [cur] = (await sql`select timeline, education from site_settings where id = 1`) as { timeline: { year: string; title: string; description: string }[]; education: unknown[] }[];
const timeline = cur!.timeline.map((t) => (t.title === "Started B.Sc. Computer Science" ? { ...t, year: "2024" } : t));
const education = [
  {
    institution: "SBR Govt. Women's College",
    degree: "B.Sc.",
    field: "Computer Science",
    start: "2024",
    end: "2028 (expected)",
    current: true,
    description: "Initiated and organised the college tech fest Synapse.",
  },
];
const socials = [
  { platform: "linkedin", label: "LinkedIn", url: D.linkedinUrl },
  { platform: "github", label: "GitHub", url: D.githubUrl },
  { platform: "instagram", label: "Instagram", url: D.instagramUrl },
];
const stats = [
  { label: "Full-stack projects built", value: 10, suffix: "+" },
  { label: "University Startup & Innovation Competition 2026", value: 0, text: "Winner" },
  { label: "VBYLD 2027", value: 0, text: "State level" },
  { label: "Synapse Tech Fest", value: 0, text: "Founder" },
];
await sql`update site_settings set
  owner_name = ${D.ownerName},
  email = ${D.email},
  whatsapp_number = ${D.whatsappNumber},
  whatsapp_message = ${D.whatsappMessage},
  location = ${D.location},
  socials = ${JSON.stringify(socials)}::jsonb,
  education = ${JSON.stringify(education)}::jsonb,
  timeline = ${JSON.stringify(timeline)}::jsonb,
  stats = ${JSON.stringify(stats)}::jsonb,
  looking_for = ${D.lookingFor},
  seo = ${JSON.stringify({
    title: "Srabani Nahak — UI/UX Designer & Full-Stack Developer",
    description: D.description,
    keywords: ["Srabani Nahak", "Srabani", "UI/UX designer", "full-stack developer", "portfolio", "Odisha", "Next.js", "case studies"],
  })}::jsonb,
  updated_at = now()
  where id = 1`;

// Section 5 — sample testimonials go; Section 1 — sample document and placeholder creative tiles go.
const t = await sql`delete from testimonials where name like 'Sample %' or company = 'Replace in /admin' returning name`;
const d = await sql`delete from documents where title like 'Sample %' returning title`;
const m = await sql`delete from media where entity_type = 'creative' and url like '/seed/%' returning url`;

// Section 8 — outcomes + the missing biggest win.
await sql`update achievements set outcome = 'participant' where slug = 'vbyld-2027-ppt-championship'`;
await sql`update achievements set outcome = 'applicant', is_featured = true where slug = 'national-startup-awards-6'`;
await sql`update achievements set outcome = 'selected' where slug = 'university-selected-venture-idea'`;
await sql`update achievements set outcome = 'organizer', is_featured = true where slug = 'synapse-founder-organizer'`;
const exists = await sql`select 1 from achievements where slug = 'university-startup-innovation-competition-2026'`;
if (!exists.length) {
  await sql`insert into achievements (title, slug, date, organizer, level, outcome, category, description, status, is_featured, sort_order)
    values ('Winner — University-level Startup and Innovation Competition 2026',
            'university-startup-innovation-competition-2026', '2026-01-01', null, 'university', 'winner', 'Startup',
            'Won the university-level Startup and Innovation Competition 2026.', 'published', true, -10)`;
}
console.log({ testimonialsRemoved: t.length, documentsRemoved: d.length, creativePlaceholdersRemoved: m.length, winnerAdded: !exists.length });
