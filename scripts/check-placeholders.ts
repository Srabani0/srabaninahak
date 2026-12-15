/**
 * Warns when placeholder strings ([SURNAME], [EMAIL], example.com, 0000000000, "Sample …",
 * "Replace in /admin", Lorem ipsum…) are left in the code, public assets or the database.
 *
 *   npm run check:placeholders            → report (exit 0)
 *   npm run check:placeholders -- --strict → exit 1 when anything is found
 *
 * Runs automatically before `npm run build` (warning only, so a deploy is never blocked by it).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

import { config } from "dotenv";

import { findPlaceholders, PLACEHOLDER_PATTERNS } from "../src/lib/site-config";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const ROOT = process.cwd();
const SCAN_DIRS = ["src", "public"];
const TEXT_EXT = new Set([".ts", ".tsx", ".js", ".mjs", ".css", ".svg", ".json", ".md", ".txt", ".html"]);
/** Files that legitimately mention the patterns (the detector itself). */
const IGNORE = new Set(["src/lib/site-config.ts"]);

const strict = process.argv.includes("--strict");
const hits: string[] = [];
/** `[TODO: …]` facts only the owner can fill in. Hidden from visitors, so they are listed but never fail --strict. */
const todos: string[] = [];

function collectTodos(id: string, value: unknown, path = ""): void {
  if (typeof value === "string") {
    for (const m of value.matchAll(/\[TODO\b[^\]]*\]/gi)) todos.push(`  ${id}.${path}  →  ${m[0]}`);
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) collectTodos(id, v, path ? `${path}.${k}` : k);
  }
}

function walk(dir: string) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = relative(ROOT, full).replace(/\\/g, "/");
    if (statSync(full).isDirectory()) {
      walk(full);
      continue;
    }
    if (!TEXT_EXT.has(extname(name)) || IGNORE.has(rel)) continue;
    const lines = readFileSync(full, "utf8").split(/\r?\n/);
    lines.forEach((line, i) => {
      for (const p of PLACEHOLDER_PATTERNS) {
        if (p.re.test(line)) hits.push(`  ${rel}:${i + 1}  ${p.label}  →  ${line.trim().slice(0, 100)}`);
      }
    });
  }
}

for (const d of SCAN_DIRS) walk(join(ROOT, d));

/** Content tables whose public text could carry placeholders. */
const TABLES = [
  "site_settings",
  "projects",
  "achievements",
  "experiences",
  "ventures",
  "events",
  "testimonials",
  "documents",
  "blog_posts",
  "gallery_albums",
  "media",
];

async function scanDatabase() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log("ℹ check-placeholders: DATABASE_URL not set — skipped the database scan.");
    return;
  }
  try {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(url);
    for (const table of TABLES) {
      // Table names come from the constant list above, never from input.
      const rows = (await sql.query(`SELECT row_to_json(t) AS r FROM ${table} t`)) as { r: Record<string, unknown> }[];
      for (const { r } of rows) {
        const id = String(r.slug ?? r.title ?? r.name ?? r.id ?? "");
        collectTodos(`${table}(${id})`, r);
        for (const f of findPlaceholders(r)) hits.push(`  db:${table}(${id}).${f.path}  ${f.label}  →  ${f.text}`);
      }
    }
  } catch (error) {
    console.log(`ℹ check-placeholders: database scan skipped (${error instanceof Error ? error.message : String(error)}).`);
  }
}

await scanDatabase();

if (todos.length) {
  console.log(`\nℹ ${todos.length} [TODO] item(s) waiting for the owner in /admin (hidden on the public site):\n`);
  console.log(todos.join("\n"));
  console.log("");
}

if (hits.length === 0) {
  console.log("✓ check-placeholders: no placeholder strings found.");
} else {
  console.warn(`\n⚠ check-placeholders: ${hits.length} placeholder string(s) found — replace them (most live in Admin → Settings):\n`);
  console.warn(hits.join("\n"));
  console.warn("");
  if (strict) process.exit(1);
}
