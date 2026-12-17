import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import type {
  AchievementOutcome,
  Availability,
  BugSeverity,
  CreativePost,
  DesignColor,
  DesignShot,
  ProcessStage,
  HeroPhotoPosition,
  CreativeBlock,
  EducationItem,
  LinkItem,
  Metric,
  Milestone,
  RichTextDoc,
  SeoSettings,
  SocialLink,
  Stat,
  TestSample,
  TimelineItem,
  ValueItem,
  WhatIDoItem,
} from "@/types/content";

/* ───────────────────────────── Enums ───────────────────────────── */

export const contentStatus = pgEnum("content_status", ["draft", "published"]);
export const achievementLevel = pgEnum("achievement_level", [
  "college",
  "institution",
  "inter_college",
  "university",
  "district",
  "state",
  "national",
  "international",
]);
export const experienceType = pgEnum("experience_type", [
  "full_time",
  "part_time",
  "internship",
  "freelance",
  "client",
]);
export const ventureStage = pgEnum("venture_stage", [
  "idea",
  "validation",
  "prototype",
  "mvp",
  "launched",
  "paused",
]);
export const skillCategory = pgEnum("skill_category", [
  "design",
  "frontend",
  "backend",
  "qa",
  "tools",
  "soft",
]);
export const mediaEntity = pgEnum("media_entity", [
  "project",
  "achievement",
  "experience",
  "venture",
  "event",
  "gallery_album",
  "blog_post",
  "creative",
  "about",
]);
export const mediaResourceType = pgEnum("media_resource_type", ["image", "raw", "video"]);
export const messageSource = pgEnum("message_source", ["form", "whatsapp"]);
export const messageStatus = pgEnum("message_status", ["new", "read", "replied", "archived"]);

/* ─────────────────────── Reusable column sets ─────────────────────── */
// Functions (not shared objects) so each table gets fresh column builders.

const id = () => uuid("id").primaryKey().defaultRandom();

const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

const publishing = () => ({
  status: contentStatus("status").notNull().default("draft"),
  isFeatured: boolean("is_featured").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
});

const coverImage = () => ({
  coverImageUrl: text("cover_image_url"),
  coverPublicId: text("cover_public_id"),
  coverImageAlt: text("cover_image_alt"),
});

const richText = (name: string) => jsonb(name).$type<RichTextDoc>();

/* ─────────────────────────── Auth ─────────────────────────── */

export const admins = pgTable("admins", {
  id: id(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: id(),
    ip: varchar("ip", { length: 64 }).notNull(),
    email: varchar("email", { length: 320 }),
    success: boolean("success").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("login_attempts_ip_created_idx").on(t.ip, t.createdAt)],
);

/* ─────────────────────────── Content ─────────────────────────── */

export const projects = pgTable(
  "projects",
  {
    id: id(),
    title: varchar("title", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 220 }).notNull(),
    summary: text("summary").notNull().default(""),
    content: richText("content"),
    category: varchar("category", { length: 80 }).notNull().default("Web App"),
    techStack: text("tech_stack").array().notNull().default(sql`'{}'::text[]`),
    role: varchar("role", { length: 200 }),
    team: varchar("team", { length: 200 }),
    startDate: date("start_date"),
    endDate: date("end_date"),
    liveUrl: text("live_url"),
    repoUrl: text("repo_url"),
    ...coverImage(),
    problem: richText("problem"),
    process: richText("process"),
    build: richText("build"),
    testing: richText("testing"),
    results: richText("results"),
    metrics: jsonb("metrics").$type<Metric[]>().notNull().default([]),
    /** Case-study extras (all optional; empty sections are hidden). */
    clientContext: text("client_context"),
    features: text("features").array().notNull().default(sql`'{}'::text[]`),
    processStages: jsonb("process_stages").$type<ProcessStage[]>().notNull().default([]),
    designColors: jsonb("design_colors").$type<DesignColor[]>().notNull().default([]),
    designFonts: text("design_fonts").array().notNull().default(sql`'{}'::text[]`),
    designComponents: text("design_components").array().notNull().default(sql`'{}'::text[]`),
    designShots: jsonb("design_shots").$type<DesignShot[]>().notNull().default([]),
    testCases: integer("test_cases"),
    bugsFound: integer("bugs_found"),
    srsUrl: text("srs_url"),
    solution: richText("solution"),
    /** Real technical problems and how they were solved, one per line. */
    challenges: text("challenges").array().notNull().default(sql`'{}'::text[]`),
    /** Observations on layout, type, colour, motion and responsiveness. */
    designNotes: text("design_notes").array().notNull().default(sql`'{}'::text[]`),
    /** Shown instead of the date range when the exact months aren't known. */
    year: integer("year"),
    duration: varchar("duration", { length: 60 }),
    /** The repo URL stays in the admin but the Source button is hidden. */
    repoPrivate: boolean("repo_private").notNull().default(false),
    demoUrl: text("demo_url"),
    demoEmail: varchar("demo_email", { length: 320 }),
    demoPassword: varchar("demo_password", { length: 120 }),
    links: jsonb("links").$type<LinkItem[]>().notNull().default([]),
    /** QA case studies. */
    qaScope: text("qa_scope").array().notNull().default(sql`'{}'::text[]`),
    testSamples: jsonb("test_samples").$type<TestSample[]>().notNull().default([]),
    bugSeverity: jsonb("bug_severity").$type<BugSeverity[]>().notNull().default([]),
    seoDescription: varchar("seo_description", { length: 200 }),
    learnings: richText("learnings"),
    ...publishing(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("projects_slug_idx").on(t.slug),
    index("projects_status_idx").on(t.status),
    index("projects_sort_idx").on(t.sortOrder),
    index("projects_created_idx").on(t.createdAt),
  ],
);

export const achievements = pgTable(
  "achievements",
  {
    id: id(),
    title: varchar("title", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 220 }).notNull(),
    date: date("date").notNull(),
    organizer: varchar("organizer", { length: 200 }),
    level: achievementLevel("level").notNull().default("college"),
    /** What actually happened — drives badge strength (order comes from the admin drag-and-drop). */
    outcome: varchar("outcome", { length: 16 }).$type<AchievementOutcome>().notNull().default("participant"),
    category: varchar("category", { length: 80 }).notNull().default("Competition"),
    description: text("description").notNull().default(""),
    content: richText("content"),
    certificateUrl: text("certificate_url"),
    certificatePublicId: text("certificate_public_id"),
    ...coverImage(),
    ...publishing(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("achievements_slug_idx").on(t.slug),
    index("achievements_status_idx").on(t.status),
    index("achievements_sort_idx").on(t.sortOrder),
    index("achievements_date_idx").on(t.date),
    index("achievements_created_idx").on(t.createdAt),
  ],
);

export const experiences = pgTable(
  "experiences",
  {
    id: id(),
    company: varchar("company", { length: 200 }).notNull(),
    companyUrl: text("company_url"),
    role: varchar("role", { length: 200 }).notNull(),
    type: experienceType("type").notNull().default("full_time"),
    location: varchar("location", { length: 120 }),
    startDate: date("start_date").notNull(),
    endDate: date("end_date"),
    isCurrent: boolean("is_current").notNull().default(false),
    description: text("description").notNull().default(""),
    content: richText("content"),
    responsibilities: text("responsibilities").array().notNull().default(sql`'{}'::text[]`),
    tech: text("tech").array().notNull().default(sql`'{}'::text[]`),
    logoUrl: text("logo_url"),
    logoPublicId: text("logo_public_id"),
    ...publishing(),
    ...timestamps(),
  },
  (t) => [
    index("experiences_status_idx").on(t.status),
    index("experiences_sort_idx").on(t.sortOrder),
    index("experiences_created_idx").on(t.createdAt),
  ],
);

export const ventures = pgTable(
  "ventures",
  {
    id: id(),
    name: varchar("name", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 220 }).notNull(),
    tagline: varchar("tagline", { length: 300 }).notNull().default(""),
    vision: text("vision").notNull().default(""),
    problem: text("problem").notNull().default(""),
    solution: text("solution").notNull().default(""),
    stage: ventureStage("stage").notNull().default("idea"),
    milestones: jsonb("milestones").$type<Milestone[]>().notNull().default([]),
    metrics: jsonb("metrics").$type<Metric[]>().notNull().default([]),
    content: richText("content"),
    ...coverImage(),
    links: jsonb("links").$type<LinkItem[]>().notNull().default([]),
    ...publishing(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("ventures_slug_idx").on(t.slug),
    index("ventures_status_idx").on(t.status),
    index("ventures_sort_idx").on(t.sortOrder),
    index("ventures_created_idx").on(t.createdAt),
  ],
);

/** Leadership & events organised/led. */
export const events = pgTable(
  "events",
  {
    id: id(),
    name: varchar("name", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 220 }).notNull(),
    role: varchar("role", { length: 200 }).notNull(),
    date: date("date").notNull(),
    location: varchar("location", { length: 200 }),
    description: text("description").notNull().default(""),
    content: richText("content"),
    ...coverImage(),
    ...publishing(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("events_slug_idx").on(t.slug),
    index("events_status_idx").on(t.status),
    index("events_sort_idx").on(t.sortOrder),
    index("events_date_idx").on(t.date),
  ],
);

export const skills = pgTable(
  "skills",
  {
    id: id(),
    name: varchar("name", { length: 120 }).notNull(),
    category: skillCategory("category").notNull(),
    proficiency: smallint("proficiency").notNull().default(3),
    icon: varchar("icon", { length: 80 }),
    ...publishing(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("skills_name_idx").on(t.name),
    index("skills_category_sort_idx").on(t.category, t.sortOrder),
    check("skills_proficiency_range", sql`${t.proficiency} BETWEEN 1 AND 5`),
  ],
);

export const projectSkills = pgTable(
  "project_skills",
  {
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.projectId, t.skillId] }), index("project_skills_skill_idx").on(t.skillId)],
);

export const achievementProjects = pgTable(
  "achievement_projects",
  {
    achievementId: uuid("achievement_id")
      .notNull()
      .references(() => achievements.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.achievementId, t.projectId] }),
    index("achievement_projects_project_idx").on(t.projectId),
  ],
);

/**
 * Every uploaded asset. Rows with entity_type/entity_id are attached to an entity
 * (gallery photos, case-study shots…); rows with null entity are library-only.
 * The same Cloudinary public_id may appear on several rows (reuse across entities).
 */
export const media = pgTable(
  "media",
  {
    id: id(),
    url: text("url").notNull(),
    publicId: text("public_id"),
    altText: text("alt_text").notNull(),
    caption: text("caption"),
    width: integer("width"),
    height: integer("height"),
    format: varchar("format", { length: 20 }),
    bytes: integer("bytes"),
    resourceType: mediaResourceType("resource_type").notNull().default("image"),
    entityType: mediaEntity("entity_type"),
    entityId: uuid("entity_id"),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps(),
  },
  (t) => [
    index("media_entity_idx").on(t.entityType, t.entityId, t.sortOrder),
    index("media_public_id_idx").on(t.publicId),
    index("media_created_idx").on(t.createdAt),
  ],
);

export const galleryAlbums = pgTable(
  "gallery_albums",
  {
    id: id(),
    title: varchar("title", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 220 }).notNull(),
    description: text("description").notNull().default(""),
    eventDate: date("event_date"),
    ...coverImage(),
    ...publishing(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("gallery_albums_slug_idx").on(t.slug),
    index("gallery_albums_status_idx").on(t.status),
    index("gallery_albums_sort_idx").on(t.sortOrder),
  ],
);

export const documents = pgTable(
  "documents",
  {
    id: id(),
    title: varchar("title", { length: 200 }).notNull(),
    category: varchar("category", { length: 80 }).notNull().default("Certificate"),
    description: text("description"),
    fileUrl: text("file_url").notNull(),
    publicId: text("public_id"),
    format: varchar("format", { length: 20 }),
    issuedBy: varchar("issued_by", { length: 200 }),
    issuedDate: date("issued_date"),
    isPublic: boolean("is_public").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps(),
  },
  (t) => [
    index("documents_public_idx").on(t.isPublic),
    index("documents_category_sort_idx").on(t.category, t.sortOrder),
  ],
);

export const blogPosts = pgTable(
  "blog_posts",
  {
    id: id(),
    title: varchar("title", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 220 }).notNull(),
    excerpt: text("excerpt").notNull().default(""),
    content: richText("content"),
    ...coverImage(),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    readingMinutes: integer("reading_minutes").notNull().default(1),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...publishing(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("blog_posts_slug_idx").on(t.slug),
    index("blog_posts_status_idx").on(t.status),
    index("blog_posts_published_idx").on(t.publishedAt),
  ],
);

export const testimonials = pgTable(
  "testimonials",
  {
    id: id(),
    name: varchar("name", { length: 120 }).notNull(),
    role: varchar("role", { length: 120 }),
    company: varchar("company", { length: 120 }),
    quote: text("quote").notNull(),
    avatarUrl: text("avatar_url"),
    avatarPublicId: text("avatar_public_id"),
    /** Optional public profile so visitors can verify the person. */
    linkedinUrl: text("linkedin_url"),
    ...publishing(),
    ...timestamps(),
  },
  (t) => [index("testimonials_status_sort_idx").on(t.status, t.sortOrder)],
);

export const messages = pgTable(
  "messages",
  {
    id: id(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    phone: varchar("phone", { length: 32 }),
    subject: varchar("subject", { length: 200 }),
    message: text("message").notNull(),
    source: messageSource("source").notNull().default("form"),
    status: messageStatus("status").notNull().default("new"),
    /** SHA-256 of IP + AUTH_SECRET — used only for rate-limiting, never stored raw. */
    ipHash: varchar("ip_hash", { length: 64 }),
    ...timestamps(),
  },
  (t) => [
    index("messages_status_idx").on(t.status),
    index("messages_created_idx").on(t.createdAt),
    index("messages_ip_created_idx").on(t.ipHash, t.createdAt),
  ],
);

/** Singleton row (id is always 1). */
export const siteSettings = pgTable(
  "site_settings",
  {
    id: integer("id").primaryKey().default(1),
    ownerName: varchar("owner_name", { length: 120 }).notNull().default("Srabani"),
    heroTitle: text("hero_title").notNull().default(""),
    heroSubtitle: text("hero_subtitle").notNull().default(""),
    heroRoles: text("hero_roles").array().notNull().default(sql`'{}'::text[]`),
    currentlyStatus: text("currently_status").notNull().default(""),
    aboutShort: text("about_short").notNull().default(""),
    aboutLong: richText("about_long"),
    photoUrl: text("photo_url"),
    photoPublicId: text("photo_public_id"),
    photoAlt: text("photo_alt"),
    /** Hero (home page) photo. Falls back to the profile photo when empty. */
    heroPhotoUrl: text("hero_photo_url"),
    heroPhotoPublicId: text("hero_photo_public_id"),
    heroPhotoAlt: text("hero_photo_alt"),
    /** Focal point for cropping the hero photo into its 4:5 frame. */
    heroPhotoPosition: varchar("hero_photo_position", { length: 16 }).$type<HeroPhotoPosition>().notNull().default("center"),
    email: varchar("email", { length: 320 }).notNull().default(""),
    whatsappNumber: varchar("whatsapp_number", { length: 20 }).notNull().default(""),
    whatsappMessage: text("whatsapp_message").notNull().default(""),
    location: varchar("location", { length: 120 }).notNull().default(""),
    availability: varchar("availability", { length: 16 })
      .$type<Availability>()
      .notNull()
      .default("open"),
    availabilityNote: text("availability_note").notNull().default(""),
    /** "What I'm looking for" line in the hero and recruiter summary. */
    lookingFor: text("looking_for").notNull().default(""),
    socials: jsonb("socials").$type<SocialLink[]>().notNull().default([]),
    resumeUrl: text("resume_url"),
    resumePublicId: text("resume_public_id"),
    accentColor: varchar("accent_color", { length: 9 }).notNull().default("#FF5A3C"),
    showWhatsappFab: boolean("show_whatsapp_fab").notNull().default(true),
    stats: jsonb("stats").$type<Stat[]>().notNull().default([]),
    timeline: jsonb("timeline").$type<TimelineItem[]>().notNull().default([]),
    values: jsonb("values").$type<ValueItem[]>().notNull().default([]),
    funFacts: text("fun_facts").array().notNull().default(sql`'{}'::text[]`),
    whatIDo: jsonb("what_i_do").$type<WhatIDoItem[]>().notNull().default([]),
    education: jsonb("education").$type<EducationItem[]>().notNull().default([]),
    creative: jsonb("creative").$type<CreativeBlock | null>(),
    /** Curated Instagram posts (image + link) on /creative. */
    creativePosts: jsonb("creative_posts").$type<CreativePost[]>().notNull().default([]),
    seo: jsonb("seo").$type<SeoSettings>().notNull().default({ title: "", description: "", keywords: [] }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check("site_settings_singleton", sql`${t.id} = 1`),
    check("site_settings_availability", sql`${t.availability} IN ('open','limited','busy')`),
  ],
);

/** Privacy-friendly analytics: no IP, no cookies, no user agent. */
export const pageViews = pgTable(
  "page_views",
  {
    id: id(),
    path: varchar("path", { length: 512 }).notNull(),
    referrer: varchar("referrer", { length: 512 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("page_views_created_idx").on(t.createdAt), index("page_views_path_idx").on(t.path)],
);

/* ─────────────────────────── Relations ─────────────────────────── */

export const projectsRelations = relations(projects, ({ many }) => ({
  projectSkills: many(projectSkills),
  achievementProjects: many(achievementProjects),
}));

export const skillsRelations = relations(skills, ({ many }) => ({
  projectSkills: many(projectSkills),
}));

export const projectSkillsRelations = relations(projectSkills, ({ one }) => ({
  project: one(projects, { fields: [projectSkills.projectId], references: [projects.id] }),
  skill: one(skills, { fields: [projectSkills.skillId], references: [skills.id] }),
}));

export const achievementsRelations = relations(achievements, ({ many }) => ({
  achievementProjects: many(achievementProjects),
}));

export const achievementProjectsRelations = relations(achievementProjects, ({ one }) => ({
  achievement: one(achievements, {
    fields: [achievementProjects.achievementId],
    references: [achievements.id],
  }),
  project: one(projects, { fields: [achievementProjects.projectId], references: [projects.id] }),
}));

/* ─────────────────────────── Inferred types ─────────────────────────── */

export type Admin = typeof admins.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type Achievement = typeof achievements.$inferSelect;
export type NewAchievement = typeof achievements.$inferInsert;
export type Experience = typeof experiences.$inferSelect;
export type NewExperience = typeof experiences.$inferInsert;
export type Venture = typeof ventures.$inferSelect;
export type NewVenture = typeof ventures.$inferInsert;
export type EventItem = typeof events.$inferSelect;
export type NewEventItem = typeof events.$inferInsert;
export type Skill = typeof skills.$inferSelect;
export type NewSkill = typeof skills.$inferInsert;
export type Media = typeof media.$inferSelect;
export type NewMedia = typeof media.$inferInsert;
export type GalleryAlbum = typeof galleryAlbums.$inferSelect;
export type DocumentItem = typeof documents.$inferSelect;
export type BlogPost = typeof blogPosts.$inferSelect;
export type Testimonial = typeof testimonials.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type SiteSettings = typeof siteSettings.$inferSelect;
export type ContentStatus = (typeof contentStatus.enumValues)[number];
export type SkillCategory = (typeof skillCategory.enumValues)[number];
export type MediaEntity = (typeof mediaEntity.enumValues)[number];
