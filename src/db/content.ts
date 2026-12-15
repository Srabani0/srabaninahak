/**
 * The portfolio's real content, written into the database by `npm run db:content`
 * (scripts/db-content.ts). Pages never import this file: once applied, /admin is the source of truth.
 *
 * - A plain value only fills a field that is still empty.
 * - fix(value, why) replaces an existing value; the reason is printed in the diff.
 * - `[TODO: …]` marks a fact only the owner knows. It shows in /admin and is hidden from visitors.
 * - shot("folder/file") is a local image, uploaded to Cloudinary when the plan is applied.
 */
import { doc, p } from "@/lib/rich-text";
import { SITE_DEFAULTS } from "@/lib/site-config";

export interface Fix {
  __fix: true;
  value: unknown;
  why: string;
}
export interface Shot {
  __shot: string;
}
export const fix = (value: unknown, why: string): Fix => ({ __fix: true, value, why });
export const shot = (path: string): Shot => ({ __shot: path });

export interface GalleryShot {
  file: string;
  alt: string;
  caption: string;
}
export interface Entry {
  /** Natural key: slug, company or skill name. */
  key: string;
  /** Only used when the row doesn't exist yet. */
  create?: Record<string, unknown>;
  set: Record<string, unknown>;
}
export interface ProjectEntry extends Entry {
  skills: string[];
  gallery: GalleryShot[];
}

const SEED = "sample text from the first seed";
const ORDER = "order from the brief";
const TYPE = "project types are Product / Client / QA / Event / Practice";
const PRIVATE = "the repository is private, so the Source button would be a 404";

export const projects: ProjectEntry[] = [
  {
    key: "petal-and-papers",
    set: {
      title: fix("Petal & Papers", "spelling of the brand"),
      summary: "Handmade gift store with a studio where customers design their own bouquet and see it before they pay.",
      category: fix("Product", TYPE),
      clientContext: "Own startup",
      role: "Founder, design + full-stack",
      team: "[TODO: team size for Petal & Papers]",
      startDate: "2025-11-01",
      techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "PostgreSQL", "Prisma", "Three.js", "Konva", "Framer Motion", "Recharts", "Zod", "Razorpay", "Cloudinary", "Brevo", "PDFKit", "Vitest", "Vercel"],
      problem: doc(p("Most gifts sold online are mass-produced, and real flowers wilt within days. Ordering something custom usually means a long WhatsApp back-and-forth, with no preview of the result before paying.")),
      solution: doc(p("An online store with a “Customize” studio. Customers design the gift themselves, see it live, add their photos or a message, and approve a preview before it is made by hand.")),
      features: [
        "Bouquet Builder in three sizes (up to 8, 16 or 30 stems) with flowers, greenery, wraps, ribbons and a gift tag, priced live as you build",
        "Drag to rearrange any stem, start from a preset, or press “Surprise me”",
        "Design Studio for photos, text and stickers on a Konva canvas, with a Three.js 3D preview and print-ready files in the exact fonts",
        "36+ customisable designs: 3D miniatures, mugs, photo frames and bouquets",
        "Razorpay and Cash on Delivery, PDF invoices with QR codes, and order emails",
        "Admin dashboard with sales charts, orders, inventory, coupons and role-based access",
        "Secure sign-in with short-lived access tokens, rotating refresh tokens and theft detection",
        "Built to be found: sitemap, social cards, structured data and llms.txt",
      ],
      challenges: [
        "Two open tabs could refresh the session at the same moment, and the theft detection then logged a genuine customer out. A refresh token now has a 30-second grace window after rotation, so a race is treated as a race, while a later reuse still ends every session.",
        "What the customer approves has to match what gets printed. Text is handled with opentype.js, so the print file uses exactly the font shown in the studio.",
      ],
      metrics: [
        { label: "Orders fulfilled", value: 30, suffix: "+" },
        { label: "Customisable designs", value: 36, suffix: "+" },
        { label: "Automated tests", value: 130 },
      ],
      results: doc(
        p("The store is live and taking orders. The idea was selected among the top 7 at university level, with grant funding released in three phases, and it won the University-level Startup and Innovation Competition 2026 with ₹1 lakh in financial assistance."),
        p("[TODO: Instagram follower count for @petalandpapers, if you want to show it]"),
      ),
      designNotes: [
        "Warm cream paper, navy text and kraft tones set a handmade mood before any product appears.",
        "Headings pair a high-contrast serif with a handwritten script, so “Forever Yours” reads like a gift tag.",
        "Product photos sit in tilted, taped polaroids on the home page.",
        "The bouquet preview stays beside the options on desktop and moves above them on a phone, with the total fixed at the bottom.",
      ],
      links: [{ label: "Instagram", url: "https://www.instagram.com/petalandpapers/" }],
      seoDescription: "Case study: Petal & Papers, a live handmade-gift store with a bouquet builder, 3D design studio, Razorpay payments and 30+ orders fulfilled.",
      isFeatured: fix(true, ORDER),
      sortOrder: fix(1, ORDER),
    },
    skills: ["Next.js", "React", "TypeScript", "Tailwind CSS", "PostgreSQL", "Prisma", "Three.js", "Framer Motion", "Vitest", "Vercel", "REST APIs"],
    gallery: [
      { file: "petal-and-papers/bouquet-builder-desktop.png", alt: "Bouquet Builder with a live sunflower bouquet and size, flower and stem options", caption: "Bouquet Builder: the preview and price update with every stem" },
      { file: "petal-and-papers/shop-desktop.png", alt: "Petal & Papers shop page with a grid of handmade products", caption: "Shop with search, categories and a customisable-only filter" },
      { file: "petal-and-papers/bouquet-builder-mobile.png", alt: "Bouquet Builder on a phone with the total fixed at the bottom", caption: "The builder on a phone" },
      { file: "petal-and-papers/home-mobile.png", alt: "Petal & Papers home page on a phone", caption: "Home page on a phone" },
    ],
  },
  {
    key: "wealthify",
    set: {
      summary: "Business dashboard for small makers: stock, orders, expenses and real profit, with an AI copilot.",
      category: fix("Product", TYPE),
      clientContext: "Own product",
      role: "Design + full-stack",
      team: "Solo",
      duration: "[TODO: month and year Wealthify was built]",
      techStack: ["React", "TypeScript", "Node.js", "Express.js", "PostgreSQL", "Prisma", "Google Gemini", "Docker", "Vite", "Tailwind CSS", "shadcn/ui", "TanStack Query", "Zustand", "Zod", "Framer Motion", "Cloudinary", "Vercel"],
      problem: doc(p("Small and handmade businesses track sales, raw materials and expenses in notebooks and WhatsApp. Owners can't see their real profit or which orders were never billed, and full ERP systems are too complex for them.")),
      solution: doc(p("One dashboard for products, inventory, orders, purchases and expenses that works out profit automatically, plus a Business Copilot that answers questions in plain English.")),
      features: [
        "Eight modules: dashboard, AI copilot, products, inventory, catalog, orders, purchases and expenses",
        "Business Copilot on Google Gemini: it works out the question, picks a tool, runs a read-only query and explains the answer",
        "PDF bills, barcodes and QR codes",
        "GST settings with custom invoice and quotation prefixes",
        "Owner and Staff roles, checked on the server",
        "Global search and dark mode",
      ],
      challenges: [
        "An AI assistant should never be able to change or leak business data. The model doesn't write SQL: it can only call registered, typed, read-only tools, and each one runs with the signed-in user's business and role.",
        "Answers can take a few seconds, so they stream to the screen with a status for each step. Only the last 10 messages are sent as history.",
      ],
      metrics: [
        { label: "Materials tracked", value: 23 },
        { label: "Suppliers", value: 4 },
        { label: "Purchases tracked", value: 4800, prefix: "₹", suffix: "+" },
      ],
      results: doc(p("Wealthify is used in production to run Petal & Papers.")),
      designNotes: [
        "Key figures come first: revenue, order profit, expenses and bottom line sit in one row above the charts.",
        "Colour carries meaning: green for profit, amber for spending, blue for actions.",
        "The sidebar is grouped the way an owner thinks: catalog, sales, finance.",
        "The sign-in card drops its illustrated panel on phones, leaving only the form.",
      ],
      demoEmail: "[TODO: demo login email for Wealthify]",
      demoPassword: "[TODO: demo login password for Wealthify]",
      seoDescription: "Case study: Wealthify, a business dashboard for small makers with automatic profit tracking and a read-only AI copilot built on Google Gemini.",
      coverImageUrl: fix(shot("wealthify/dashboard-desktop.png"), "the current image shows your browser tabs; this is the same screenshot cropped to the app"),
      coverImageAlt: fix("Wealthify dashboard with revenue, profit, expenses and trend charts", "describes the image"),
      isFeatured: fix(true, ORDER),
      sortOrder: fix(2, ORDER),
    },
    skills: ["React", "TypeScript", "Node.js", "Express.js", "PostgreSQL", "Prisma", "Gemini API", "Prompt Engineering", "Docker", "Tailwind CSS", "Framer Motion", "REST APIs", "Vercel"],
    gallery: [
      { file: "wealthify/home-desktop.png", alt: "Wealthify sign-in page", caption: "Sign-in page" },
      { file: "wealthify/home-mobile.png", alt: "Wealthify sign-in page on a phone", caption: "Sign-in on a phone" },
    ],
  },
  {
    key: "krishnam-fabrics",
    set: {
      title: fix("Krishnam HRMS (Krishnam Fabrics)", "name from the brief"),
      summary: "Attendance, salary and payments for a textile business, used every day to manage its labourers.",
      category: fix("Client", TYPE),
      clientContext: "Krishnam Fabrics, textile business",
      role: "[TODO: your role on Krishnam HRMS]",
      year: 2026,
      techStack: ["Next.js", "React", "TypeScript", "Supabase", "PostgreSQL", "Tailwind CSS", "React Hook Form", "Zod", "jsPDF", "Brevo", "Vercel"],
      problem: doc(p("A textile business pays its labourers by the day, with half days, double duty and advances in the mix. It needed one reliable place to record attendance and know exactly what each person is owed.")),
      solution: doc(p("A private web app where attendance is marked once a day and monthly salaries calculate themselves, with advances, payment status and reports in the same place.")),
      features: [
        "Attendance with five states: present, half day, double duty (×2), 1.5 duty and absent, with “mark all” and live counts",
        "Monthly attendance sheet with gross, advance and net totals, exportable as CSV",
        "Automatic monthly salary with advances, paid and unpaid status, and CSV or PDF export",
        "Lock a month once it is settled so its figures can't change",
        "Reports across 24 months, plus a JSON backup",
        "Audit log of who changed what",
        "Email and password changes confirmed with a 6-digit code sent by email",
      ],
      challenges: [
        "A raise today must not rewrite last month's salary. The daily wage is copied into each month when salaries are calculated, locked months refuse recalculation, and every recalculation is written to an audit log.",
        "Salary data has to stay private even if a page has a bug, so access is enforced in the database with row-level security, using the role inside the signed-in user's token.",
      ],
      metrics: [{ label: "Active labourers managed", value: 26 }],
      results: doc(p("In daily use at Krishnam Fabrics. The app is private, so the screenshots here show only the sign-in page and no worker data.")),
      designNotes: [
        "A calm slate blue carries the brand from the logo to the main button.",
        "The sign-in page has one job: two labelled fields, a clear button and a password-reset link.",
        "The layout stays a single column from desktop to phone.",
      ],
      designColors: [{ name: "Slate blue", hex: "#42578D" }],
      repoPrivate: fix(true, PRIVATE),
      liveUrl: fix("https://krishnam-fabrics-sigma.vercel.app/login", "opens the login page directly"),
      seoDescription: "Case study: Krishnam HRMS, an attendance and salary system in daily use at a textile business, with automatic wages, month locking and audit logs.",
      coverImageUrl: fix(shot("krishnam-hrms/login-desktop.png"), "the current image shows the client's live dashboard and an admin's email address"),
      coverImageAlt: fix("Krishnam HRMS sign-in page", "describes the new image"),
      isFeatured: fix(true, ORDER),
      sortOrder: fix(3, ORDER),
    },
    skills: ["Next.js", "React", "TypeScript", "Tailwind CSS", "PostgreSQL", "Vercel"],
    gallery: [{ file: "krishnam-hrms/login-mobile.png", alt: "Krishnam HRMS sign-in page on a phone", caption: "Sign-in on a phone" }],
  },
  {
    key: "tirumula-infotech",
    set: {
      summary: "Website and lead portal for an authorised Tally partner in Berhampur, with live pricing and demo requests.",
      category: fix("Client", TYPE),
      clientContext: "Tirumula Infotech, Tally ERP partner in Berhampur",
      role: "[TODO: your role on Tirumula Infotech]",
      duration: "[TODO: year Tirumula Infotech was built]",
      techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Prisma", "PostgreSQL", "Zod", "Cloudinary", "Vercel"],
      problem: doc(p("A local Tally partner needed a modern website that explains its services and industry modules clearly, and turns visitors into demo and quote requests.")),
      solution: doc(p("A marketing site with an interactive module explorer, clear pricing and an enquiry form within easy reach, backed by an admin portal for following up on each lead.")),
      features: [
        "Interactive module explorer: GST compliance, multi-currency, payroll, bank reconciliation, stock, and security and backup",
        "Industry solutions for hotels, automobile dealers and jewellers",
        "Pricing for three editions with user-count and duration toggles, including 18% GST",
        "Enquiry form, WhatsApp chat and a downloadable brochure, with the source of each enquiry tracked",
        "Admin portal for leads, notes and status, page content, gallery and newsletter, with CSV export",
        "Spam protection: five enquiries per hour from one address",
      ],
      challenges: [
        "The admin pages are guarded by middleware that runs on the edge, where the token library can't run. The middleware only checks that a session exists and redirects early; every route handler then verifies the token properly before touching data.",
      ],
      results: doc(p("[TODO: a real result for Tirumula Infotech, e.g. number of enquiries since launch]")),
      designNotes: [
        "Deep navy to green gradients with mint highlights run through every page header.",
        "Serif headlines over a clean sans body make a software reseller feel established.",
        "Curved section edges lead the eye from the dark hero into the light content.",
        "On phones the main buttons go full width and stack, with “Get Free Quote” first.",
      ],
      repoPrivate: fix(true, PRIVATE),
      coverImageAlt: fix("Tirumula Infotech home page: Power Your Business with Tally Prime", "more descriptive than “Home Page”"),
      seoDescription: "Case study: a website and lead portal for Tirumula Infotech, an authorised Tally partner, with a module explorer, live pricing and enquiry tracking.",
      isFeatured: fix(true, ORDER),
      sortOrder: fix(4, ORDER),
    },
    skills: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Prisma", "PostgreSQL", "Vercel"],
    gallery: [
      { file: "tirumula-infotech/solutions-desktop.png", alt: "Industry solutions page for hotels, dealerships and jewellers", caption: "Industry solutions" },
      { file: "tirumula-infotech/contact-desktop.png", alt: "Contact page with the enquiry form", caption: "Enquiry form" },
      { file: "tirumula-infotech/home-mobile.png", alt: "Tirumula Infotech home page on a phone", caption: "Home page on a phone" },
    ],
  },
  {
    key: "nexus-infotech",
    set: {
      summary: "Website for a software company in Odisha, with hand-drawn details and a product-suite explorer.",
      category: fix("Client", TYPE),
      clientContext: "Nexus Infotech, software company in Odisha",
      duration: "[TODO: year the Nexus Infotech website was built]",
      techStack: ["React", "TypeScript", "Vite", "Tailwind CSS", "Framer Motion", "TanStack Query", "Node.js", "Express.js", "Prisma", "PostgreSQL", "Zod", "Recharts"],
      problem: doc(p("Nexus Infotech offers custom software and its own “Nex” product suite for seven industries. Its website had to make that range easy to grasp and lead visitors to a conversation.")),
      solution: doc(p("A single scrolling story: what the company does, which products fit your industry, how the team works, and a “Project Blueprint” form that starts the conversation.")),
      features: [
        "Industry tabs that show the matching products from the Nex suite",
        "Hand-drawn doodles: a rocket, a robot and small code files around the hero",
        "Light and dark themes",
        "Animated statistics and a client logo strip",
        "“Project Blueprint” contact form where only the essentials are required",
        "Admin dashboard for leads, bookings, visitors and reports",
      ],
      challenges: [
        "Visit statistics shouldn't come at the cost of privacy. IP addresses are stored only as hashes, raw visits are deleted after 7 days, and the location lookup falls back to a second service if the first has no answer.",
      ],
      results: doc(p("[TODO: what you personally built on the Nexus Infotech site, and any real result]")),
      designNotes: [
        "One strong violet on near-white marks every action and highlight.",
        "Line-art sketches give a technical company a human touch.",
        "The headline mixes a heavy sans with a light italic for “Business”, so it has rhythm without an image.",
        "The contact section switches to near-black, which makes the form the clear final stop.",
      ],
      designColors: [{ name: "Nexus violet", hex: "#5B3DF5" }],
      repoPrivate: fix(true, PRIVATE),
      coverImageAlt: fix("Nexus Infotech home page: Designed for your Business, Engineered for Growth", "more descriptive than “Hero section”"),
      seoDescription: "Case study: the Nexus Infotech website, with an industry product explorer, dark mode, hand-drawn details and a privacy-friendly admin dashboard.",
      isFeatured: fix(false, ORDER),
      sortOrder: fix(5, ORDER),
    },
    skills: ["React", "TypeScript", "Tailwind CSS", "Framer Motion", "Node.js", "Express.js", "Prisma", "PostgreSQL", "REST APIs"],
    gallery: [
      { file: "nexus-infotech/home-900-desktop.png", alt: "Line-art buildings for seven industries above the Nex product cards", caption: "Industries and the Nex product suite" },
      { file: "nexus-infotech/home-1800-desktop.png", alt: "Our Digital Capabilities section with illustrated service cards", caption: "Services with line-art illustrations" },
      { file: "nexus-infotech/home-mobile.png", alt: "Nexus Infotech home page on a phone", caption: "Home page on a phone" },
    ],
  },
  {
    key: "nyayax",
    create: { title: "NyayaX", status: "draft" },
    set: {
      summary: "QA case study of an Indian legal-tech platform connecting clients, lawyers and law firms.",
      category: "QA",
      clientContext: "[TODO: client for NyayaX (via Nexus Infotech?) and whether it may be named publicly]",
      role: "[TODO: your QA role on NyayaX]",
      duration: "[TODO: NyayaX testing dates]",
      liveUrl: "https://www.nyayax.com",
      content: doc(p("NyayaX helps people find verified lawyers, book consultations, share documents and follow their case in one place. This is a testing case study, not a build.")),
      qaScope: ["[TODO: flows you tested on NyayaX, one per line]"],
      testing: doc(p("[TODO: test strategy, tools, browsers and devices used on NyayaX]")),
      results: doc(p("[TODO: number of test cases, bugs found by severity, and the outcome on NyayaX]")),
      designNotes: [
        "Deep teal with an amber call to action keeps a serious subject approachable.",
        "The hero shows a sample booking card, so the product is clear before any reading.",
        "Four numbered steps explain the process in plain words.",
      ],
      coverImageUrl: shot("nyayax/home-desktop.png"),
      coverImageAlt: "NyayaX home page: Justice Made Accessible For Everyone",
      seoDescription: "QA case study: testing NyayaX, an Indian legal-tech platform for finding lawyers, booking consultations and tracking cases.",
      sortOrder: 6,
    },
    skills: ["Manual Testing", "Test Case Design"],
    gallery: [],
  },
  {
    key: "aowl",
    set: {
      summary: "Story-driven site for a creative marketing lab, hosted by an owl who notices what others miss.",
      category: fix("[TODO: AOWL type (Client, Product or Practice)]", "“Web” is not one of the types; hidden until you pick one"),
      role: "[TODO: your role on AOWL]",
      duration: "[TODO: year AOWL was built]",
      techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Framer Motion", "next-themes"],
      problem: doc(p("Most agency websites look alike. AOWL (Ad Or What Labs) sells attention, so its own site had to show that idea within the first few seconds.")),
      solution: doc(p("A site told as a story. A four-scene hero introduces an owl that spots what others miss, and the same character guides visitors through the services.")),
      features: [
        "Four-scene animated hero over a line-art skyline, with a Replay button",
        "Owl mascot with speech bubbles, drawn as custom SVG",
        "Seven service pages with their own illustrations",
        "“The Owl's Observations”, a pinboard of short marketing insights",
        "Light and dark themes",
      ],
      challenges: [
        "An intro animation is fun once and annoying the fifth time. The hero plays once per session, and returning visitors or anyone who prefers reduced motion go straight to the final scene, without the server and browser disagreeing on what to show first.",
      ],
      designNotes: [
        "Cream, black and amber echo the owl's own colours.",
        "Headlines change voice: a tall condensed sans for statements, a soft serif for explanations.",
        "Each page gives the owl a new line, which ties separate pages into one story.",
        "On phones the owl moves below the text, so the message comes first.",
      ],
      coverImageAlt: fix("AOWL home page in dark mode: Most Marketing Looks The Same", "more descriptive than “service page”"),
      seoDescription: "Case study: AOWL, a story-driven marketing site built with Next.js and Framer Motion, with a four-scene animated hero and a custom owl mascot.",
      isFeatured: fix(false, ORDER),
      sortOrder: fix(7, ORDER),
    },
    skills: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Framer Motion", "Vercel"],
    gallery: [
      { file: "aowl/about-desktop.png", alt: "AOWL about page: We see things you miss", caption: "About page" },
      { file: "aowl/branding-desktop.png", alt: "AOWL branding service page with the owl mascot", caption: "One of seven service pages" },
      { file: "aowl/about-mobile.png", alt: "AOWL about page on a phone", caption: "About page on a phone" },
    ],
  },
  {
    key: "synapse-26",
    create: { title: "Synapse'26", status: "published" },
    set: {
      summary: "Event site for Synapse'26, the two-day tech fest of SBR Govt. Women's College, Berhampur.",
      category: "Event",
      clientContext: "Dept. of Computer Science, SBR Govt. Women's College",
      role: "[TODO: did you design and build the Synapse'26 site?]",
      startDate: "2026-01-12",
      endDate: "2026-01-13",
      techStack: ["HTML", "CSS", "JavaScript"],
      problem: doc(p("Participants needed one place to see the six competitions, read the rules and know where to be at what time.")),
      solution: doc(p("A three-page, space-themed site: an opening page for the theme “Beyond the Digital World”, a page with every competition and its rules, and a timeline of the event.")),
      features: [
        "Six competitions: Code Craft, Bug Buster, Code Relay, Tech Trivia, Solution Sprint and Project Expo",
        "Details for each competition on demand, plus a downloadable brochure and rule book",
        "Hour-by-hour event timeline",
      ],
      metrics: [
        { label: "Participants", value: 30, suffix: "+" },
        { label: "Competitions", value: 6 },
      ],
      designNotes: [
        "Near-black violet with drifting particles sets the space theme.",
        "A pink-to-orange gradient is kept for headlines and buttons, so both stand out on the dark page.",
        "Competitions are equal cards with one icon each, in two columns on desktop and one on a phone.",
      ],
      liveUrl: "https://synapse-26-tau.vercel.app",
      repoUrl: "[TODO: Synapse'26 source link]",
      coverImageUrl: shot("synapse-26/home-desktop.png"),
      coverImageAlt: "Synapse'26 home page: Beyond the Digital World",
      seoDescription: "Synapse'26: the event website for a two-day college tech fest in Berhampur, with six competitions, rules and a timeline.",
      sortOrder: 8,
    },
    skills: ["HTML & CSS", "JavaScript"],
    gallery: [
      { file: "synapse-26/competition-desktop.png", alt: "Synapse'26 competition cards", caption: "Competitions" },
      { file: "synapse-26/timeline-desktop.png", alt: "Synapse'26 event timeline for day one", caption: "Event timeline" },
      { file: "synapse-26/competition-mobile.png", alt: "Synapse'26 competitions on a phone", caption: "Competitions on a phone" },
    ],
  },
  {
    key: "greenfield-public-school",
    create: { title: "Greenfield Public School", status: "published" },
    set: {
      summary: "Practice project: a website for a fictional school, taken from wireframe to responsive page.",
      category: "Practice",
      clientContext: "[TODO: was Greenfield made for a course, e.g. 1Stop?]",
      year: 2025,
      techStack: ["HTML", "CSS", "Bootstrap", "Bootstrap Icons", "JavaScript"],
      problem: doc(p("An exercise in going from a blank page to a complete small website: parents should find the academics, faculty and contact details without searching. The school is fictional.")),
      solution: doc(p("The page was drawn as wireframes first, then built as one responsive page with Bootstrap.")),
      features: ["Image carousel in the hero", "Academics, faculty and contact sections reachable from the top menu", "Contact form", "Responsive layout with a collapsing menu"],
      processStages: [
        { stage: "wireframe", title: "Wireframe: top of the page", description: "Hero carousel, about and academics.", image: { url: shot("greenfield-school/wireframe-1.jpg"), publicId: null, alt: "Wireframe of the hero, about and academics sections" } },
        { stage: "wireframe", title: "Wireframe: bottom of the page", description: "Faculty, contact form and footer.", image: { url: shot("greenfield-school/wireframe-2.jpg"), publicId: null, alt: "Wireframe of the faculty, contact and footer sections" } },
        { stage: "build", title: "The built page", description: "The same order of sections, now responsive.", image: { url: shot("greenfield-school/school-website-desktop.png"), publicId: null, alt: "Built Greenfield Public School home page" } },
      ],
      designNotes: ["Teal and green keep the page calm and school-like.", "Poppins is used throughout, with weight alone separating headings from text.", "Cards in threes repeat for academics and faculty, so the page is easy to scan."],
      liveUrl: "https://srabani0.github.io/School-Website/",
      repoUrl: "https://github.com/Srabani0/School-Website",
      coverImageUrl: shot("greenfield-school/school-website-desktop.png"),
      coverImageAlt: "Greenfield Public School home page",
      seoDescription: "Practice project: a responsive website for a fictional school, shown from wireframe to finished page. Built with HTML, CSS and Bootstrap.",
      sortOrder: 9,
    },
    skills: ["HTML & CSS", "JavaScript", "Wireframing"],
    gallery: [{ file: "greenfield-school/school-website-mobile.png", alt: "Greenfield Public School on a phone", caption: "Home page on a phone" }],
  },
];

export const achievements: (Entry & { projects: string[] })[] = [
  {
    key: "university-startup-innovation-competition-2026",
    set: {
      title: fix("Winner, University-level Startup and Innovation Competition 2026", "title from the brief"),
      organizer: fix("Government of Odisha", "capital letters"),
      level: fix("university", "was saved as “college” because the admin had no university level then"),
      description: fix("Won the university-level Startup and Innovation Competition 2026 with Petal & Papers, with ₹1 lakh in financial assistance.", "adds the venture and the award"),
      content: doc(p("I entered with Petal & Papers, the handmade gift store where customers design their own bouquet. It won at university level and came with ₹1 lakh in financial assistance for the venture.")),
    },
    projects: ["petal-and-papers"],
  },
  {
    key: "university-selected-venture-idea",
    set: {
      title: fix("Top 7 Venture Idea, University Selection", SEED),
      date: fix("2026-02-01", "only the month is known; shown as “Feb 2026”"),
      level: fix("university", "was “college”"),
      description: fix("Petal & Papers was selected among the top 7 venture ideas at the university, with a grant released in three phases.", SEED),
      content: fix(doc(p("The University Innovation Cell selected Petal & Papers among its top 7 venture ideas. The grant is released in three phases.")), SEED),
      sortOrder: fix(1, ORDER),
    },
    projects: ["petal-and-papers"],
  },
  {
    key: "vbyld-2027-ppt-championship",
    set: {
      title: fix("2nd Place, District Level PPT Championship (VBYLD 2027)", "actual result from the brief"),
      date: fix("2026-11-01", "only the month is known; shown as “Nov 2026”"),
      organizer: fix("Ganjam District Administration, Dept. of Sports & Youth Services, MY Bharat", "organiser from the brief"),
      level: fix("district", "the award is for the district round"),
      outcome: fix("runner_up", "2nd place"),
      description: fix("2nd place in the district round of the Viksit Bharat Young Leaders Dialogue 2027, advancing to state level.", SEED),
      content: fix(doc(p("The award came from the Collector and District Magistrate of Ganjam. I now lead a three-member team at state level.")), SEED),
      sortOrder: fix(2, ORDER),
    },
    projects: [],
  },
  {
    key: "codekriti-designathon-2025",
    create: { title: "2nd Place, Designathon, CodeKriti 4.0", status: "published" },
    set: {
      date: "2025-03-04",
      organizer: "Coding, Design and Development Club, PMEC Berhampur",
      level: "inter_college",
      outcome: "runner_up",
      category: "Design",
      description: "2nd place in the Designathon at CodeKriti 4.0, Parala Maharaja Engineering College, Berhampur.",
      isFeatured: true,
      sortOrder: 3,
    },
    projects: [],
  },
  {
    key: "innovation-startup-competition-2025",
    create: { title: "Winner, Innovation & Startup Competition 2025", status: "published" },
    set: {
      date: "2025-08-01",
      organizer: "SBR Govt. Women's College",
      level: "institution",
      outcome: "winner",
      category: "Startup",
      description: "Won the institution-level competition with CreatorSpace, along with a cash prize.",
      isFeatured: true,
      sortOrder: 4,
    },
    projects: [],
  },
  {
    key: "devxtreme-2025",
    create: { title: "Top 5, DevXtreme 2025", status: "published" },
    set: {
      date: "2025-03-04",
      organizer: "Coding, Design and Development Club, PMEC Berhampur",
      level: "state",
      outcome: "finalist",
      category: "Hackathon",
      description: "Top 5 in an 8-hour state-level hackathon with MediConnect, an AI symptom checker.",
      content: doc(p("We were a first-year team of four and built MediConnect, an AI symptom checker, in eight hours.")),
      isFeatured: true,
      sortOrder: 5,
    },
    projects: [],
  },
  {
    key: "synapse-founder-organizer",
    set: {
      title: fix("Founder & Organizer, Synapse Tech Fest", "same title style as the others"),
      description: fix("Founded and organised Synapse, the tech fest of SBR Govt. Women's College.", SEED),
      content: fix(null, "the sample text claimed talks and workshops that aren't confirmed"),
      sortOrder: fix(6, ORDER),
    },
    projects: ["synapse-26"],
  },
  {
    key: "national-startup-awards-6",
    set: {
      title: fix("National Startup Awards 6.0", "the “Applied” badge already says it"),
      date: fix("2026-06-01", "only the month is known; shown as “Jun 2026”"),
      description: fix("Applied with DSA Quest, a story-based platform for learning data structures and algorithms.", SEED),
      content: fix(null, "the sample text mentioned traction notes that aren't confirmed"),
      sortOrder: fix(7, ORDER),
    },
    projects: [],
  },
];

export const experiences: Entry[] = [
  {
    key: "Petal & Papers",
    create: { company: "Petal & Papers", status: "published" },
    set: {
      role: "Founder & Full-Stack Developer",
      type: "full_time",
      location: "Brahmapur, Odisha",
      companyUrl: "https://www.petalandpapers.com",
      startDate: "2025-11-01",
      isCurrent: true,
      description: "A handmade gifting brand with its own online store and design studio.",
      responsibilities: [
        "Founded the brand, and designed, built and launched its store end to end",
        "Selected among the top 7 venture ideas at university level, with grant funding released in three phases",
        "30+ orders fulfilled so far",
      ],
      tech: ["Next.js", "React", "TypeScript", "PostgreSQL", "Prisma", "Three.js"],
      sortOrder: 0,
    },
  },
  {
    key: "Nexus Infotech",
    set: {
      role: fix("Software Engineer Intern", "role from your brief and resume"),
      type: fix("internship", "was part-time"),
      location: fix("Brahmapur, Odisha (on-site)", "was “India”"),
      companyUrl: "https://www.nexusinfotech.co",
      startDate: fix("2026-04-01", "Apr 2026 in your brief and resume"),
      endDate: "2026-10-01",
      isCurrent: fix(false, "the internship ended in Oct 2026"),
      description: fix("Design, development and QA on client and internal web projects.", SEED),
      responsibilities: fix(
        [
          "Designed the UI/UX for 5+ client and internal projects, from wireframes to final screens",
          "Built frontend features and backend API routes for several projects running in parallel",
          "Ran QA before each release",
          "Wrote SRS documents",
        ],
        SEED,
      ),
      sortOrder: fix(1, "Petal & Papers is current, so it goes first"),
    },
  },
  {
    key: "Client projects (via Nexus Infotech)",
    set: { status: fix("draft", "merged into the Nexus Infotech entry; hidden, not deleted") },
  },
];

export const ventures: Entry[] = [
  {
    key: "foundflow-petal-and-papers",
    set: {
      stage: fix("launched", "the store is live with 30+ orders"),
      problem: fix("Custom gifts mean long chats, unclear prices and no preview before you pay. Real flowers wilt in days.", SEED),
      solution: fix("A store where you design the gift yourself, see it live, and approve a preview before it is made by hand.", SEED),
      content: fix(doc(p("FoundFlow is the company and Petal & Papers is its first brand: handmade flowers, frames and miniatures that customers design online.")), "adds what the store sells"),
      metrics: [
        { label: "Orders fulfilled", value: 30, suffix: "+" },
        { label: "Customisable designs", value: 36, suffix: "+" },
        { label: "Product categories", value: 9 },
      ],
      milestones: fix(
        [
          { date: "Nov 2025", title: "Petal & Papers started", done: true },
          { date: "Jan 2026", title: "Won the University-level Startup and Innovation Competition", done: true },
          { date: "Feb 2026", title: "Selected among the top 7 venture ideas, with a grant in three phases", done: true },
          { date: "2026", title: "Store and design studio live, 30+ orders fulfilled", done: true },
        ],
        "sample milestones replaced with confirmed ones",
      ),
      links: [
        { label: "Visit the store", url: "https://www.petalandpapers.com" },
        { label: "Instagram", url: "https://www.instagram.com/petalandpapers/" },
      ],
      coverImageUrl: fix(shot("petal-and-papers/home-desktop.png"), "placeholder sketch"),
      coverImageAlt: fix("Petal & Papers home page with handmade bouquets in polaroid frames", "describes the new image"),
      sortOrder: fix(0, "the launched venture goes first"),
    },
  },
  {
    key: "dsa-quest",
    set: {
      milestones: fix(
        [
          { date: "Jun 2026", title: "Applied to the National Startup Awards 6.0", done: true },
          { date: "Next", title: "[TODO: DSA Quest's current stage and next milestone]", done: false },
        ],
        "the other sample milestones aren't confirmed",
      ),
      content: fix(null, SEED),
      sortOrder: fix(1, "after the launched venture"),
    },
  },
];

export const events: Entry[] = [
  {
    key: "synapse",
    set: {
      name: fix("Synapse Tech Fest", "same name as everywhere else"),
      role: fix("Founder & Organizer", "same role as everywhere else"),
      description: fix("Founded and organised Synapse, the tech fest of SBR Govt. Women's College. The 2026 edition had six competitions and 30+ participants over two days.", SEED),
      content: fix(null, "the sample text mentioned sponsors and volunteers that aren't confirmed"),
    },
  },
  {
    key: "vbyld-2027",
    set: {
      name: fix("VBYLD 2027 PPT Championship", "same name style as the others"),
      date: fix("2026-11-01", "only the month is known"),
      description: fix("Leading a three-member team at state level, after 2nd place in the Ganjam district round of the Viksit Bharat Young Leaders Dialogue 2027.", SEED),
      content: fix(null, SEED),
    },
  },
];

/** From the resume. Proficiency is a neutral 3 until the owner sets it. */
const NEW_SKILLS = [
  ["Framer Motion", "frontend"],
  ["Three.js", "frontend"],
  ["Express.js", "backend"],
  ["Prisma", "backend"],
  ["Vitest", "qa"],
  ["Docker", "tools"],
  ["Gemini API", "tools"],
  ["Prompt Engineering", "tools"],
] as const;
export const skills: Entry[] = NEW_SKILLS.map(([name, category], i) => ({ key: name, create: { name, status: "published" }, set: { category, proficiency: 3, sortOrder: 30 + i } }));

export const settings: Record<string, unknown> = {
  heroRoles: fix(["Full-Stack Developer", "UI/UX Designer", "Startup Founder"], "your headline"),
  heroSubtitle: fix("Full-stack developer, UI/UX designer and startup founder. I take ideas from a first sketch through design, code and testing to a live product.", "adds “startup founder”"),
  currentlyStatus: fix("Running Petal & Papers, a live handmade-gift store", "the live venture is the stronger line"),
  aboutShort: fix(
    "I'm a B.Sc. Computer Science student, full-stack developer and UI/UX designer. I founded Petal & Papers, a live handmade-gift store, and I enjoy the whole journey from wireframe to tested release.",
    "removes @b_creative_0 and the ended Nexus role",
  ),
  aboutLong: fix(
    doc(
      p("My favourite part of building software is the moment a scribble on paper becomes something people can click. I work across design, frontend, backend and QA, so I can carry an idea all the way to a finished product."),
      p("In 2025 I founded Petal & Papers, a handmade gift store where customers design their own bouquet. I also built Wealthify, the dashboard that runs its stock, orders and profit."),
      p("In 2026 I was a software engineer intern at Nexus Infotech, working on client and internal projects from wireframes to QA and SRS documents. At college I founded the tech fest Synapse, and I lead a team at the Viksit Bharat Young Leaders Dialogue."),
    ),
    "updates the Nexus role and adds Petal & Papers and Wealthify",
  ),
  photoUrl: fix(shot("_site/headshot.jpg"), "placeholder portrait"),
  photoAlt: fix("Srabani Nahak, smiling, against a violet background", "describes the new photo"),
  heroPhotoUrl: fix(shot("_site/headshot.jpg"), "the brief asks for the violet headshot"),
  heroPhotoAlt: fix("Srabani Nahak, smiling, against a violet background", "describes the new photo"),
  location: fix(SITE_DEFAULTS.location, "location from the brief"),
  availabilityNote: fix(SITE_DEFAULTS.availabilityNote, "wording from the brief"),
  socials: fix(
    [
      { platform: "linkedin", label: "LinkedIn", url: SITE_DEFAULTS.linkedinUrl },
      { platform: "github", label: "GitHub", url: SITE_DEFAULTS.githubUrl },
    ],
    "corrects the LinkedIn link and removes Instagram",
  ),
  stats: fix(
    [
      { label: "Full-stack projects built", value: 5, suffix: "+" },
      { label: "University Startup & Innovation Competition 2026", value: 0, text: "Winner" },
      { label: "VBYLD 2027", value: 0, text: "State level" },
      { label: "Synapse Tech Fest", value: 0, text: "Founder" },
    ],
    "the project count is 5+, not 10+",
  ),
  timeline: fix(
    [
      { year: "2024", title: "Started B.Sc. Computer Science", description: "At SBR Govt. Women's College, Berhampur University." },
      { year: "2025", title: "Founded Synapse", description: "Started and organised the college tech fest." },
      { year: "2025", title: "Started Petal & Papers", description: "A handmade gift brand with its own online store." },
      { year: "2026", title: "Won at university level", description: "Winner of the Startup and Innovation Competition, with ₹1 lakh for the venture." },
      { year: "2026", title: "Interned at Nexus Infotech", description: "Design, development and QA on client and internal projects." },
    ],
    "Nexus was dated 2025; adds the confirmed milestones",
  ),
  funFacts: fix(["I keep a sketchbook just for UI ideas.", "I explain algorithms using stories (it works!)."], "removes the line about the Instagram page"),
  education: fix(
    [
      { institution: "SBR Govt. Women's College, Berhampur University", degree: "B.Sc.", field: "Computer Science", start: "Jul 2024", end: "Jul 2028", current: true },
      { institution: "Mahamayee Mahila Mahavidyalaya, Berhampur", degree: "Intermediate", field: "Science", start: "Jul 2021", end: "Jun 2023" },
    ],
    "full dates and the second entry from the brief",
  ),
  creative: fix(
    {
      instagramHandle: "",
      instagramUrl: "",
      tagline: "Be Creative",
      description: "Ideas about creativity, critical thinking and turning creative skills into income.",
      topics: ["Creativity", "Critical thinking", "Monetizing creative skills"],
    },
    "removes the Instagram page",
  ),
};
