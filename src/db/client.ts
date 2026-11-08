import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { serverEnv } from "@/lib/env";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { livechatDb?: { pool: Pool; db: Database } };

function create() {
  const pool = new Pool({ connectionString: serverEnv().DATABASE_URL, max: 10 });
  return { pool, db: drizzle(pool, { schema }) };
}

/** Lazily created so `next build` never needs a database connection. */
export function getDb(): Database {
  globalForDb.livechatDb ??= create();
  return globalForDb.livechatDb.db;
}

export async function closeDb() {
  await globalForDb.livechatDb?.pool.end();
  globalForDb.livechatDb = undefined;
}
