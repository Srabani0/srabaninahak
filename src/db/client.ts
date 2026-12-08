import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
}

/**
 * Neon HTTP driver: one stateless fetch per query — ideal for serverless/edge.
 * Use `db.batch([...])` when several writes must succeed or fail together.
 */
export const db = drizzle(neon(url), { schema, casing: "snake_case" });
export type Database = typeof db;
export { schema };
