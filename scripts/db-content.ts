/**
 * Puts the content of src/db/content.ts into the database, in two steps so nothing is written
 * before the diff has been read:
 *
 *   npm run db:content             → reads the database, writes content-plan.json + content-diff.md. Changes nothing.
 *   npm run db:content -- --apply  → applies exactly that plan. A field edited since is skipped, not overwritten.
 *
 * Only empty fields are filled; existing values change only where content.ts gives a reason.
 * Images come from CONTENT_IMAGES_DIR (default ../_project-sources/screens) and are uploaded to
 * Cloudinary on --apply. --local-images copies them to public/local-images instead (testing only).
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { config } from "dotenv";
config({ path: ".env.local", quiet: true });
config({ quiet: true });

import { neon } from "@neondatabase/serverless";
import { and, eq, getTableColumns, type Column } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import sharp from "sharp";

import * as content from "../src/db/content";
import * as schema from "../src/db/schema";
import { richTextToPlain } from "../src/lib/rich-text";
import type { RichTextDoc } from "../src/types/content";

const APPLY = process.argv.includes("--apply");
const LOCAL = process.argv.includes("--local-images");
const IMAGES = process.env.CONTENT_IMAGES_DIR ?? join("..", "_project-sources", "screens");
const PLAN = "content-plan.json";
const DIFF = "content-diff.md";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const HOST = new URL(url).host;
const sql = neon(url);
const db = drizzle(sql, { schema });

type Row = Record<string, unknown>;
interface Change {
  field: string;
  before: unknown;
  after: unknown;
  why: string;
}
interface Op {
  table: TableName;
  key: string;
  kind: "insert" | "update";
  values: Row;
  changes: Change[];
  /** Differs from content.ts but was typed by the owner, so it stays. */
  kept: string[];
}
interface Link {
  table: "project_skills" | "achievement_projects";
  left: string;
  right: string;
  kind: "add" | "remove";
}
interface Plan {
  host: string;
  ops: Op[];
  links: Link[];
  galleries: { project: string; shots: content.GalleryShot[] }[];
  removedMedia: { id: string; url: string; why: string }[];
}

const TABLES = {
  settings: { table: schema.siteSettings, name: "site_settings", key: "id" },
  skills: { table: schema.skills, name: "skills", key: "name" },
  projects: { table: schema.projects, name: "projects", key: "slug" },
  achievements: { table: schema.achievements, name: "achievements", key: "slug" },
  experiences: { table: schema.experiences, name: "experiences", key: "company" },
  ventures: { table: schema.ventures, name: "ventures", key: "slug" },
  events: { table: schema.events, name: "events", key: "slug" },
} as const;
type TableName = keyof typeof TABLES;

const isFix = (v: unknown): v is content.Fix => typeof v === "object" && v !== null && "__fix" in v;
const isShot = (v: unknown): v is content.Shot => typeof v === "object" && v !== null && "__shot" in v;
const isEmpty = (v: unknown) => v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);
const camel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
const plain = (v: unknown): unknown => JSON.parse(JSON.stringify(v ?? null));
/** True when a column already holds the uploaded copy of this shot. */
const holdsShot = (url: unknown, s: content.Shot) => typeof url === "string" && url.replace(/\//g, "-").includes(s.__shot.replace(/\.\w+$/, "").replace(/^_site\//, "").replace(/\//g, "-"));
const same = (a: unknown, b: unknown) => isDeepStrictEqual(plain(a), plain(b)) || (isEmpty(a) && isEmpty(b)) || (isEmpty(a) && b === false) || (a === false && isEmpty(b));

/** Raw rows, so the diff also works before the latest migration has added the new columns. */
async function read(name: string): Promise<Row[]> {
  const rows = (await sql.query(`SELECT row_to_json(t) AS r FROM "${name}" t`)) as { r: Row }[];
  return rows.map(({ r }) => Object.fromEntries(Object.entries(r).map(([k, v]) => [camel(k), v])));
}

/* ───────────── Plan ───────────── */

function diffRow(table: TableName, entry: content.Entry, current: Row | undefined): Op | null {
  if (!current && !entry.create) throw new Error(`${table} "${entry.key}" is missing and has no create values`);
  const changes: Change[] = [];
  const kept: string[] = [];
  for (const [field, raw] of Object.entries(entry.set)) {
    const after = isFix(raw) ? raw.value : raw;
    const before = current?.[field] ?? null;
    if (same(before, after) || (isShot(after) && holdsShot(before, after)) || (field === "processStages" && !isEmpty(before))) continue;
    if (!current || isEmpty(before) || isFix(raw)) changes.push({ field, before, after, why: isFix(raw) ? raw.why : "was empty" });
    else kept.push(field);
  }
  if (current && changes.length + kept.length === 0) return null;
  const values = Object.fromEntries(changes.map((c) => [c.field, c.after]));
  return { table, key: entry.key, kind: current ? "update" : "insert", values: current ? values : { [TABLES[table].key]: entry.key, ...entry.create, ...values }, changes, kept };
}

async function makePlan(): Promise<Plan> {
  const rows = {} as Record<TableName, Row[]>;
  for (const [k, t] of Object.entries(TABLES)) rows[k as TableName] = await read(t.name);
  const [media, projectSkills, achievementProjects] = [await read("media"), await read("project_skills"), await read("achievement_projects")];
  const find = (t: TableName, key: string) => rows[t].find((r) => String(r[TABLES[t].key]) === key);
  const keyOf = (t: TableName, id: unknown) => String(rows[t].find((r) => r.id === id)?.[TABLES[t].key] ?? "");

  const ops = [
    diffRow("settings", { key: "1", set: content.settings }, find("settings", "1")),
    ...(["skills", "projects", "achievements", "experiences", "ventures", "events"] as const).flatMap((t) => content[t].map((e) => diffRow(t, e, find(t, e.key)))),
  ].filter((op): op is Op => op !== null);

  const links: Link[] = [];
  for (const p of content.projects) {
    const id = find("projects", p.key)?.id;
    const current = id ? projectSkills.filter((l) => l.projectId === id).map((l) => keyOf("skills", l.skillId)) : [];
    for (const s of p.skills) if (!current.includes(s)) links.push({ table: "project_skills", left: p.key, right: s, kind: "add" });
    for (const s of current) if (!p.skills.includes(s)) links.push({ table: "project_skills", left: p.key, right: s, kind: "remove" });
  }
  for (const a of content.achievements) {
    const id = find("achievements", a.key)?.id;
    const current = id ? achievementProjects.filter((l) => l.achievementId === id).map((l) => keyOf("projects", l.projectId)) : [];
    for (const p of a.projects) if (!current.includes(p)) links.push({ table: "achievement_projects", left: a.key, right: p, kind: "add" });
  }

  const galleries = content.projects.flatMap((p) => {
    const id = find("projects", p.key)?.id;
    const have = new Set(media.filter((m) => id && m.entityId === id).map((m) => m.altText));
    const shots = p.gallery.filter((g) => !have.has(g.alt));
    return shots.length ? [{ project: p.key, shots }] : [];
  });
  const removedMedia = media
    .filter((m) => m.entityType === "project" && m.publicId === "portfolio/projects/lvupsai73gfg9zn67il7")
    .map((m) => ({ id: String(m.id), url: String(m.url), why: "shows your browser tabs and login email; a clean sign-in screenshot replaces it (the file stays in your media library)" }));

  return { host: HOST, ops, links, galleries, removedMedia };
}

function show(v: unknown): string {
  if (isEmpty(v)) return "_(empty)_";
  if (isShot(v)) return `image \`${v.__shot}\``;
  if (Array.isArray(v) && v.every((x) => typeof x === "string")) return v.join(" · ");
  if (typeof v === "object" && v !== null) {
    if ((v as { type?: string }).type === "doc") return richTextToPlain(v as RichTextDoc).replace(/\n+/g, " / ");
    return `\`${JSON.stringify(v)}\``;
  }
  return String(v);
}

function toMarkdown(plan: Plan): string {
  const cell = (v: unknown) => show(v).replace(/\|/g, "\\|").replace(/\n/g, " ");
  const out = ["# Database changes waiting for approval", "", "Nothing here has been applied yet.", ""];
  for (const op of plan.ops) {
    const isNew = op.kind === "insert";
    out.push(`## ${op.table}: ${op.key}${isNew ? ` (new, ${String(op.values.status)})` : ""}`, "");
    if (op.changes.length) {
      out.push("| Field | Now | After | Why |", "|---|---|---|---|");
      for (const c of op.changes) out.push(`| ${c.field} | ${cell(c.before)} | ${cell(c.after)} | ${isNew ? "new" : cell(c.why)} |`);
      out.push("");
    }
    if (op.kept.length) out.push(`Left as you typed them: ${op.kept.join(", ")}`, "");
  }
  out.push("## Links between items", "", ...plan.links.map((l) => `- ${l.kind}: ${l.left} ↔ ${l.right}`), "");
  out.push("## New gallery images", "", ...plan.galleries.flatMap((g) => g.shots.map((s) => `- ${g.project}: \`${s.file}\` (${s.caption})`)), "");
  out.push("## Removed from a gallery", "", ...plan.removedMedia.map((m) => `- ${m.url}: ${m.why}`), "");
  return out.join("\n");
}

/* ───────────── Images ───────────── */

interface Uploaded {
  url: string;
  publicId: string | null;
  width: number;
  height: number;
  bytes: number;
  format: string;
}

async function upload(file: string): Promise<Uploaded> {
  const path = join(IMAGES, file);
  if (!existsSync(path)) throw new Error(`Image not found: ${path}`);
  const data = readFileSync(path);
  if (LOCAL) {
    const { width = 0, height = 0, format = "" } = await sharp(data).metadata();
    const target = join("public", "local-images", file);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(path, target);
    return { url: `/local-images/${file}`, publicId: null, width, height, bytes: data.length, format };
  }
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  if (!cloud || !key || !secret) throw new Error("Cloudinary environment variables are missing");
  // A fixed public_id means a second run replaces the file instead of adding a copy.
  const params: Record<string, string> = {
    folder: file.startsWith("_site/") ? "portfolio/site" : "portfolio/projects",
    overwrite: "true",
    public_id: file.replace(/\.\w+$/, "").replace(/^_site\//, "").replace(/\//g, "-"),
    timestamp: String(Math.floor(Date.now() / 1000)),
  };
  const toSign = Object.entries(params).map(([k, v]) => `${k}=${v}`).join("&"); // keys above are already alphabetical
  const form = new FormData();
  for (const [k, v] of Object.entries(params)) form.append(k, v);
  form.append("api_key", key);
  form.append("signature", createHash("sha1").update(toSign + secret).digest("hex"));
  form.append("file", new Blob([new Uint8Array(data)]), basename(file));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: form });
  if (!res.ok) throw new Error(`Upload of ${file} failed: ${res.status} ${await res.text()}`);
  const r = (await res.json()) as { secure_url: string; public_id: string; width: number; height: number; bytes: number; format: string };
  console.log(`  ↑ ${file}`);
  return { url: r.secure_url, publicId: r.public_id, width: r.width, height: r.height, bytes: r.bytes, format: r.format };
}

const uploads = new Map<string, Promise<Uploaded>>();
function uploadOnce(file: string): Promise<Uploaded> {
  const started = uploads.get(file) ?? upload(file);
  uploads.set(file, started);
  return started;
}

const PUBLIC_ID_FIELD: Record<string, string> = { coverImageUrl: "coverPublicId", photoUrl: "photoPublicId", heroPhotoUrl: "heroPhotoPublicId" };

/** Replaces shot() markers with uploaded URLs and fills the matching public-id field. */
async function resolveImages(values: Row): Promise<Row> {
  const out: Row = {};
  for (const [k, v] of Object.entries(values)) {
    out[k] = v;
    if (isShot(v)) {
      const up = await uploadOnce(v.__shot);
      out[k] = up.url;
      if (PUBLIC_ID_FIELD[k]) out[PUBLIC_ID_FIELD[k]] = up.publicId;
    } else if (k === "processStages") {
      out[k] = await Promise.all(
        (v as { image?: { url: unknown; alt: string } }[]).map(async (st) => {
          if (!st.image || !isShot(st.image.url)) return st;
          const up = await uploadOnce(st.image.url.__shot);
          return { ...st, image: { url: up.url, publicId: up.publicId, alt: st.image.alt } };
        }),
      );
    }
  }
  return out;
}

/* ───────────── Apply ───────────── */

async function applyPlan(plan: Plan) {
  if (plan.host !== HOST) throw new Error(`This plan was made for ${plan.host}. Run the command without --apply first.`);
  const [anyProject] = await read("projects");
  if (anyProject && !("solution" in anyProject)) throw new Error("Run `npm run db:migrate` first: the new columns don't exist yet.");

  for (const op of plan.ops) {
    const { table, name, key } = TABLES[op.table];
    const current = (await read(name)).find((r) => String(r[key]) === op.key);
    if (op.kind === "insert") {
      if (current) console.log(`  – ${op.table} ${op.key}: already exists, skipped`);
      else await db.insert(table).values((await resolveImages(op.values)) as never);
      continue;
    }
    if (!current) throw new Error(`${op.table} ${op.key} no longer exists`);
    const safe = op.changes.filter((c) => {
      const unchanged = same(current[c.field], c.before);
      if (!unchanged) console.log(`  – ${op.table} ${op.key}.${c.field}: edited since the diff, left alone`);
      return unchanged;
    });
    if (!safe.length) continue;
    const column = (getTableColumns(table) as Record<string, Column>)[key]!;
    const values = await resolveImages(Object.fromEntries(safe.map((c) => [c.field, c.after])));
    await db
      .update(table)
      .set(values as never)
      .where(eq(column, key === "id" ? Number(op.key) : op.key));
  }

  const ids = async (name: string, key: string) => new Map((await read(name)).map((r) => [String(r[key]), String(r.id)]));
  const [projectIds, skillIds, achievementIds] = [await ids("projects", "slug"), await ids("skills", "name"), await ids("achievements", "slug")];
  const need = (m: Map<string, string>, k: string) => {
    const id = m.get(k);
    if (!id) throw new Error(`Missing row: ${k}`);
    return id;
  };
  for (const l of plan.links) {
    if (l.table === "achievement_projects") {
      await db.insert(schema.achievementProjects).values({ achievementId: need(achievementIds, l.left), projectId: need(projectIds, l.right) }).onConflictDoNothing();
      continue;
    }
    const row = { projectId: need(projectIds, l.left), skillId: need(skillIds, l.right) };
    if (l.kind === "add") await db.insert(schema.projectSkills).values(row).onConflictDoNothing();
    else await db.delete(schema.projectSkills).where(and(eq(schema.projectSkills.projectId, row.projectId), eq(schema.projectSkills.skillId, row.skillId)));
  }

  for (const m of plan.removedMedia) await db.delete(schema.media).where(eq(schema.media.id, m.id));
  for (const g of plan.galleries) {
    const entityId = need(projectIds, g.project);
    const have = new Set((await read("media")).filter((m) => m.entityId === entityId).map((m) => m.altText));
    for (const [i, s] of g.shots.entries()) {
      if (have.has(s.alt)) continue;
      await db.insert(schema.media).values({ ...(await uploadOnce(s.file)), altText: s.alt, caption: s.caption, entityType: "project", entityId, sortOrder: i });
    }
  }
}

if (APPLY) {
  if (!existsSync(PLAN)) throw new Error(`No plan found. Run \`npm run db:content\` first and read ${DIFF}.`);
  await applyPlan(JSON.parse(readFileSync(PLAN, "utf8")) as Plan);
  console.log("✅ Content applied. Redeploy, or save anything in /admin, to refresh the cached pages.");
} else {
  const plan = await makePlan();
  writeFileSync(PLAN, JSON.stringify(plan, null, 1));
  writeFileSync(DIFF, toMarkdown(plan));
  const fields = plan.ops.reduce((n, o) => n + o.changes.length, 0);
  const images = plan.galleries.reduce((n, g) => n + g.shots.length, 0);
  console.log(`📝 ${fields} field changes in ${plan.ops.length} rows, ${plan.links.length} links, ${images} gallery images. Read ${DIFF}; nothing was changed.`);
}
