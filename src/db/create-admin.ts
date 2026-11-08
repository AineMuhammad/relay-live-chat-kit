import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { parseArgs } from "node:util";
import { Pool } from "pg";
import { z } from "zod";
import { agentCreateInput } from "@/lib/validation";
import { createAgent } from "@/server/agents";
import * as schema from "./schema";

// Creates the first admin on a fresh (e.g. production) database:
//   npm run db:create-admin -- --name "Ada Lovelace" --email ada@example.com --password '…'
const { values } = parseArgs({
  options: { name: { type: "string" }, email: { type: "string" }, password: { type: "string" } },
});

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const input = agentCreateInput.parse({ ...values, role: "admin" });
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    const agent = await createAgent(drizzle(pool, { schema }), input);
    console.log(`✓ admin created: ${agent.email}`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof z.ZodError ? z.prettifyError(error) : error instanceof Error ? error.message : error);
  process.exit(1);
});
