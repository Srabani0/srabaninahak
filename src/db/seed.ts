/**
 * Seeds the single admin (from env) and sample content.
 *
 *   npm run db:seed                 → create admin if missing, seed content if tables are empty
 *   npm run db:seed -- --reset-admin → also overwrite the existing admin's email/password from env
 *   npm run db:seed -- --reset       → wipe ALL content (+ media) and re-seed; also resets admin
 *
 * Messages, page views and login attempts are never deleted by this script.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import { count, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";

import { readingMinutes } from "@/lib/rich-text";
import * as schema from "./schema";
import {
  achievementsSeed,
  blogSeed,
  documentsSeed,
  eventsSeed,
  experiencesSeed,
  galleryAlbumsSeed,
  projectsSeed,
  settingsSeed,
  skillsSeed,
  testimonialsSeed,
  venturesSeed,
} from "./seed-data";

const args = new Set(process.argv.slice(2));
const RESET = args.has("--reset");
const RESET_ADMIN = RESET || args.has("--reset-admin");

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const db = drizzle(neon(url), { schema });

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set to seed the admin.");
  if (password.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters.");

  const existing = await db.select({ id: schema.admins.id }).from(schema.admins).limit(1);
  const passwordHash = await bcrypt.hash(password, 12);

  if (existing.length === 0) {
    await db.insert(schema.admins).values({ email, passwordHash });
    console.log(`👤 Admin created (${email})`);
  } else if (RESET_ADMIN) {
    // Single-admin system: always update the one existing row.
    await db.update(schema.admins).set({ email, passwordHash }).where(eq(schema.admins.id, existing[0]!.id));
    console.log(`👤 Admin credentials reset from env (${email})`);
  } else {
    console.log("👤 Admin already exists — skipped (use --reset-admin to overwrite from env)");
  }
}

async function wipeContent() {
  console.log("🧹 Wiping content tables…");
  // Join tables first (FK cascade would also handle it).
  await db.delete(schema.projectSkills);
  await db.delete(schema.achievementProjects);
  await db.delete(schema.media);
  await db.delete(schema.projects);
  await db.delete(schema.achievements);
  await db.delete(schema.experiences);
  await db.delete(schema.ventures);
  await db.delete(schema.events);
  await db.delete(schema.skills);
  await db.delete(schema.galleryAlbums);
  await db.delete(schema.documents);
  await db.delete(schema.blogPosts);
  await db.delete(schema.testimonials);
  await db.delete(schema.siteSettings);
}

async function seedContent() {
  const contactEmail = process.env.CONTACT_TO_EMAIL || "[EMAIL]@example.com";

  await db
    .insert(schema.siteSettings)
    .values({ id: 1, ...settingsSeed(contactEmail) })
    .onConflictDoNothing();

  const skillRows = await db.insert(schema.skills).values(skillsSeed).returning({ id: schema.skills.id, name: schema.skills.name });
  const skillId = new Map(skillRows.map((s) => [s.name, s.id]));

  const projectRows = await db
    .insert(schema.projects)
    .values(projectsSeed.map(({ skills: _skills, ...p }) => p))
    .returning({ id: schema.projects.id, slug: schema.projects.slug });
  const projectId = new Map(projectRows.map((p) => [p.slug, p.id]));

  const projectSkillRows = projectsSeed.flatMap((p) =>
    p.skills
      .map((name) => ({ projectId: projectId.get(p.slug), skillId: skillId.get(name) }))
      .filter((r): r is { projectId: string; skillId: string } => Boolean(r.projectId && r.skillId)),
  );
  if (projectSkillRows.length) await db.insert(schema.projectSkills).values(projectSkillRows);

  const achievementRows = await db
    .insert(schema.achievements)
    .values(achievementsSeed.map(({ projects: _projects, ...a }) => a))
    .returning({ id: schema.achievements.id, slug: schema.achievements.slug });
  const achievementLinks = achievementsSeed.flatMap((a) => {
    const aId = achievementRows.find((r) => r.slug === a.slug)?.id;
    return a.projects
      .map((slug) => ({ achievementId: aId, projectId: projectId.get(slug) }))
      .filter((r): r is { achievementId: string; projectId: string } => Boolean(r.achievementId && r.projectId));
  });
  if (achievementLinks.length) await db.insert(schema.achievementProjects).values(achievementLinks);

  await db.insert(schema.experiences).values(experiencesSeed);
  const ventureRows = await db
    .insert(schema.ventures)
    .values(venturesSeed)
    .returning({ id: schema.ventures.id, slug: schema.ventures.slug });
  const eventRows = await db
    .insert(schema.events)
    .values(eventsSeed)
    .returning({ id: schema.events.id, slug: schema.events.slug });

  // Gallery albums + their photos (in media).
  const mediaRows: schema.NewMedia[] = [];
  for (const [i, album] of galleryAlbumsSeed.entries()) {
    const [row] = await db
      .insert(schema.galleryAlbums)
      .values({
        title: album.title,
        slug: album.slug,
        description: album.description,
        coverImageUrl: `/seed/photo-${album.photos[0]}.svg`,
        coverImageAlt: `${album.title} cover (placeholder sketch)`,
        status: "published",
        sortOrder: i,
      })
      .returning({ id: schema.galleryAlbums.id });
    album.photos.forEach((n, j) =>
      mediaRows.push({
        url: `/seed/photo-${n}.svg`,
        altText: `${album.title} — placeholder photo ${j + 1}`,
        format: "svg",
        entityType: "gallery_album",
        entityId: row!.id,
        sortOrder: j,
      }),
    );
  }

  // A few case-study / detail photos for other entities.
  const attach = (entityType: schema.MediaEntity, entityId: string | undefined, photos: number[], label: string) =>
    entityId &&
    photos.forEach((n, j) =>
      mediaRows.push({ url: `/seed/photo-${n}.svg`, altText: `${label} — placeholder photo ${j + 1}`, format: "svg", entityType, entityId, sortOrder: j }),
    );
  attach("project", projectId.get("dsa-quest"), [11, 1, 2], "DSA Quest");
  attach("project", projectId.get("petal-and-papers"), [3, 4], "Petal & Papers");
  attach("event", eventRows.find((e) => e.slug === "synapse")?.id, [5, 7, 8], "Synapse");
  attach("venture", ventureRows.find((v) => v.slug === "dsa-quest")?.id, [9, 10], "DSA Quest venture");
  attach("achievement", achievementRows.find((a) => a.slug === "vbyld-2027-ppt-championship")?.id, [6, 10], "VBYLD");
  [1, 2, 3, 4].forEach((n, j) =>
    mediaRows.push({ url: `/seed/photo-${n + 4}.svg`, altText: `Be Creative post placeholder ${j + 1}`, format: "svg", entityType: "creative", sortOrder: j }),
  );
  await db.insert(schema.media).values(mediaRows);

  await db.insert(schema.documents).values(
    documentsSeed.map((d, i) => ({ ...d, fileUrl: "/seed/certificate.svg", format: "svg", isPublic: true, sortOrder: i })),
  );

  const now = Date.now();
  await db.insert(schema.blogPosts).values(
    blogSeed.map((b, i) => ({
      ...b,
      readingMinutes: readingMinutes(b.content),
      coverImageUrl: `/seed/photo-${11 + i}.svg`,
      coverImageAlt: `${b.title} cover sketch`,
      publishedAt: new Date(now - (i + 1) * 14 * 86_400_000),
      status: "published" as const,
      sortOrder: i,
    })),
  );

  await db
    .insert(schema.testimonials)
    .values(testimonialsSeed.map((t, i) => ({ ...t, status: "published" as const, isFeatured: true, sortOrder: i })));

  console.log(
    `🌱 Seeded: ${projectRows.length} projects, ${achievementRows.length} achievements, ${skillRows.length} skills, ` +
      `${ventureRows.length} ventures, ${eventRows.length} events, ${galleryAlbumsSeed.length} albums, ${mediaRows.length} media`,
  );
}

/** Fills settings fields added after the first seed (only when they are still empty). */
async function backfillSettings() {
  const [row] = await db.select({ education: schema.siteSettings.education }).from(schema.siteSettings).limit(1);
  if (row && row.education.length === 0) {
    const defaults = settingsSeed(process.env.CONTACT_TO_EMAIL || "[EMAIL]@example.com");
    await db.update(schema.siteSettings).set({ education: defaults.education }).where(eq(schema.siteSettings.id, 1));
    console.log("🧩 Backfilled settings.education");
  }
}

async function main() {
  const started = Date.now();
  await seedAdmin();

  if (RESET) await wipeContent();

  const [{ value: projectCount } = { value: 0 }] = await db.select({ value: count() }).from(schema.projects);
  if (projectCount > 0) {
    console.log("📦 Content already present — skipped (use --reset to wipe and re-seed)");
    await backfillSettings();
  } else {
    await seedContent();
  }
  console.log(`✅ Seed finished in ${Date.now() - started}ms`);
}

main().catch((err: unknown) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
