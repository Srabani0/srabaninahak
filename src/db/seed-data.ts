/**
 * First-run settings, skills and blog posts. Projects, achievements, experience, ventures and events
 * come from src/db/content.ts (npm run db:content). Everything is editable in /admin afterwards.
 * Identity and contact details come from SITE_DEFAULTS (src/lib/site-config.ts).
 * No placeholder strings — `npm run check:placeholders` fails the review if any appear.
 */
import { doc, h, p, ul } from "@/lib/rich-text";
import { SITE_DEFAULTS } from "@/lib/site-config";
import type { NewSkill, SiteSettings } from "./schema";

export const settingsSeed = (contactEmail: string): Omit<SiteSettings, "id" | "updatedAt"> => ({
  ownerName: SITE_DEFAULTS.ownerName,
  heroTitle: "I turn rough sketches into products people love.",
  heroSubtitle:
    "Full-stack developer & UI/UX designer — I take ideas from a napkin sketch through design, frontend, backend and QA.",
  heroRoles: ["Designer", "Developer", "Tester", "Organizer"],
  currentlyStatus: "Building a story-based DSA learning game",
  aboutShort:
    "I'm a B.Sc. Computer Science student and the founder of Petal & Papers, a live handmade-gift store. I like the whole journey, from wireframes and SRS docs to shipping and testing, and I also organise tech events.",
  aboutLong: doc(
    p(
      "My favourite part of building software is the moment a scribble on paper becomes something people can click. I work across the whole stack — design, frontend, backend and QA — so I can carry an idea all the way to a polished product.",
    ),
    p(
      "At Nexus Infotech I worked as a software engineer intern on client and internal projects: UI/UX, frontend, API routes, QA and SRS documents. Outside work I initiated our college tech fest Synapse, lead a team at the Viksit Bharat Young Leaders Dialogue, and build ventures of my own.",
    ),
  ),
  photoUrl: null,
  photoPublicId: null,
  photoAlt: null,
  heroPhotoUrl: null,
  heroPhotoPublicId: null,
  heroPhotoAlt: null,
  heroPhotoPosition: "center",
  email: contactEmail,
  whatsappNumber: SITE_DEFAULTS.whatsappNumber,
  whatsappMessage: SITE_DEFAULTS.whatsappMessage,
  location: SITE_DEFAULTS.location,
  availability: "open",
  availabilityNote: SITE_DEFAULTS.availabilityNote,
  lookingFor: SITE_DEFAULTS.lookingFor,
  socials: [
    { platform: "linkedin", label: "LinkedIn", url: SITE_DEFAULTS.linkedinUrl },
    { platform: "github", label: "GitHub", url: SITE_DEFAULTS.githubUrl },
  ],
  resumeUrl: null,
  resumePublicId: null,
  accentColor: "#FF5A3C",
  showWhatsappFab: true,
  stats: [
    { label: "Full-stack projects built", value: 5, suffix: "+" },
    { label: "University Startup & Innovation Competition 2026", value: 0, text: "Winner" },
    { label: "VBYLD 2027", value: 0, text: "State level" },
    { label: "Synapse Tech Fest", value: 0, text: "Founder" },
  ],
  timeline: [
    { year: "2024", title: "Started B.Sc. Computer Science", description: "Joined SBR Govt. Women's College and wrote my first real program." },
    { year: "2024", title: "Fell in love with design", description: "Started sketching interfaces before coding them — and never stopped." },
    { year: "2025", title: "Joined Nexus Infotech", description: "Client + internal projects, SRS documents and end-to-end deliverables." },
    { year: "2025", title: "Launched Synapse", description: "Initiated and organised our college's first tech fest." },
    { year: "2026", title: "Building ventures", description: "A gamified DSA platform and FoundFlow / Petal & Papers." },
  ],
  values: [
    { title: "Sketch first", description: "Every good product starts as a messy drawing. I think on paper before I think in code." },
    { title: "Own the whole loop", description: "Design, build, test, ship, learn. I care about the parts nobody sees." },
    { title: "Make it kind", description: "Accessible, fast and friendly software is a form of respect." },
  ],
  funFacts: [
    "I keep a sketchbook just for UI ideas.",
    "I explain algorithms using stories (it works!).",
  ],
  whatIDo: [
    { area: "design", title: "Design", description: "User flows, wireframes, high-fidelity UI and design systems.", tools: ["Figma", "Canva", "Design systems"] },
    { area: "frontend", title: "Frontend", description: "Accessible, animated, responsive interfaces.", tools: ["React", "Next.js", "TypeScript", "Tailwind"] },
    { area: "backend", title: "Backend", description: "APIs, databases and auth that stay out of the way.", tools: ["Node.js", "PostgreSQL", "Drizzle"] },
    { area: "qa", title: "QA", description: "Test plans, manual + automated testing and SRS-driven acceptance.", tools: ["Playwright", "Vitest", "Test cases"] },
  ],
  education: [
    {
      institution: "SBR Govt. Women's College",
      degree: "B.Sc.",
      field: "Computer Science",
      start: "2024",
      end: "2028 (expected)",
      current: true,
      description: "Initiated and organised the college tech fest Synapse.",
    },
  ],
  creativePosts: [],
  creative: {
    instagramHandle: "",
    instagramUrl: "",
    tagline: "Be Creative",
    description:
      "A page about creativity, critical thinking and turning creative skills into income — short, practical ideas you can try today.",
    topics: ["Creativity", "Critical thinking", "Monetizing creative skills"],
  },
  seo: {
    title: "Srabani Nahak — UI/UX Designer & Full-Stack Developer",
    description: SITE_DEFAULTS.description,
    keywords: ["Srabani Nahak", "Srabani", "UI/UX designer", "full-stack developer", "portfolio", "Odisha", "Next.js"],
  },
});

const baseSkills: NewSkill[] = [
  // Design
  { name: "Figma", category: "design", proficiency: 4, icon: "figma" },
  { name: "Wireframing", category: "design", proficiency: 5, icon: "pen-tool" },
  { name: "Design Systems", category: "design", proficiency: 4, icon: "layers" },
  { name: "Canva", category: "design", proficiency: 5, icon: "palette" },
  // Frontend
  { name: "HTML & CSS", category: "frontend", proficiency: 5, icon: "code" },
  { name: "JavaScript", category: "frontend", proficiency: 4, icon: "braces" },
  { name: "TypeScript", category: "frontend", proficiency: 4, icon: "file-code" },
  { name: "React", category: "frontend", proficiency: 4, icon: "atom" },
  { name: "Next.js", category: "frontend", proficiency: 4, icon: "triangle" },
  { name: "Tailwind CSS", category: "frontend", proficiency: 5, icon: "wind" },
  // Backend
  { name: "Node.js", category: "backend", proficiency: 4, icon: "server" },
  { name: "PostgreSQL", category: "backend", proficiency: 3, icon: "database" },
  { name: "REST APIs", category: "backend", proficiency: 4, icon: "plug" },
  { name: "Drizzle ORM", category: "backend", proficiency: 3, icon: "droplets" },
  // QA
  { name: "Manual Testing", category: "qa", proficiency: 5, icon: "clipboard-check" },
  { name: "Test Case Design", category: "qa", proficiency: 4, icon: "list-checks" },
  { name: "Playwright", category: "qa", proficiency: 3, icon: "theater" },
  { name: "SRS Documentation", category: "qa", proficiency: 5, icon: "file-text" },
  // Tools
  { name: "Git & GitHub", category: "tools", proficiency: 4, icon: "git-branch" },
  { name: "VS Code", category: "tools", proficiency: 5, icon: "terminal" },
  { name: "Vercel", category: "tools", proficiency: 4, icon: "cloud" },
  // Soft
  { name: "Leadership", category: "soft", proficiency: 5, icon: "flag" },
  { name: "Public Speaking", category: "soft", proficiency: 4, icon: "mic" },
  { name: "Event Management", category: "soft", proficiency: 5, icon: "calendar" },
  { name: "Storytelling", category: "soft", proficiency: 5, icon: "book-open" },
];

export const skillsSeed: NewSkill[] = baseSkills.map((s, i) => ({ ...s, status: "published" as const, sortOrder: i }));

export const blogSeed = [
  {
    title: "Why I sketch before I code",
    slug: "why-i-sketch-before-i-code",
    excerpt: "A messy drawing saves me hours of rewriting. Here's my paper-first workflow.",
    tags: ["design", "process"],
    content: doc(
      p("Every project I build starts in a cheap notebook. Not Figma, not VS Code — paper."),
      h(2, "Paper is fast and forgiving"),
      p("When an idea is still fragile, tools with pixels make it feel finished too early. Paper keeps it honest."),
      h(2, "My workflow"),
      ul(["Scribble the user's goal in one sentence", "Draw 3 ugly versions of the main screen", "Pick one, annotate edge cases", "Only then open the editor"]),
    ),
  },
  {
    title: "Teaching algorithms with stories",
    slug: "teaching-algorithms-with-stories",
    excerpt: "Binary search is a detective narrowing down suspects. Here's why stories make DSA stick.",
    tags: ["dsa", "learning"],
    content: doc(
      p("When I explained binary search as a detective eliminating half the suspects every round, my friend never forgot it."),
      h(2, "Stories give structure"),
      p("A narrative creates hooks for memory — characters, stakes, and a satisfying ending."),
    ),
  },
];
