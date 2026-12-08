/**
 * Applies SQL migrations from /drizzle using the direct (unpooled) Neon connection.
 * Run with `npm run db:migrate`.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL_UNPOOLED / DATABASE_URL is not set");
  const db = drizzle(neon(url));
  console.log("⏳ Running migrations…");
  const started = Date.now();
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log(`✅ Migrations applied in ${Date.now() - started}ms`);
}

main().catch((err: unknown) => {
  console.error("❌ Migration failed:", err);
  process.exit(1);
});
