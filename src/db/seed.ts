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
import { SITE_DEFAULTS } from "@/lib/site-config";
import * as schema from "./schema";
import { blogSeed, settingsSeed, skillsSeed } from "./seed-data";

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
  const contactEmail = SITE_DEFAULTS.email;

  await db
    .insert(schema.siteSettings)
    .values({ id: 1, ...settingsSeed(contactEmail) })
    .onConflictDoNothing();

  const skillRows = await db.insert(schema.skills).values(skillsSeed).returning({ id: schema.skills.id });

  const now = Date.now();
  await db.insert(schema.blogPosts).values(
    blogSeed.map((b, i) => ({
      ...b,
      readingMinutes: readingMinutes(b.content),
      publishedAt: new Date(now - (i + 1) * 14 * 86_400_000),
      status: "published" as const,
      sortOrder: i,
    })),
  );

  console.log(`🌱 Seeded settings, ${skillRows.length} skills and ${blogSeed.length} blog posts. Next: npm run db:content`);
}

/** Fills settings fields added after the first seed (only when they are still empty). */
async function backfillSettings() {
  const [row] = await db.select({ education: schema.siteSettings.education }).from(schema.siteSettings).limit(1);
  if (row && row.education.length === 0) {
    const defaults = settingsSeed(SITE_DEFAULTS.email);
    await db.update(schema.siteSettings).set({ education: defaults.education }).where(eq(schema.siteSettings.id, 1));
    console.log("🧩 Backfilled settings.education");
  }
}

async function main() {
  const started = Date.now();
  await seedAdmin();

  if (RESET) await wipeContent();

  const [{ value: contentCount } = { value: 0 }] = await db.select({ value: count() }).from(schema.skills);
  if (contentCount > 0) {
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
