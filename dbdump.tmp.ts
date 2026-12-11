import { config } from "dotenv";
config({ path: ".env.local" });
const { neon } = await import("@neondatabase/serverless");
const sql = neon(process.env.DATABASE_URL!);
const q = process.argv[2];
const rows = await sql.query(q);
console.log(JSON.stringify(rows, null, 1));
