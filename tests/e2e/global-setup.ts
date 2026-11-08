import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { runMigrations } from "../../src/db/migrator";
import * as schema from "../../src/db/schema";
import { seedDemoData } from "../../src/db/seed-data";
import { testDatabaseUrl } from "../test-database";
import { E2E_SITE } from "./support";

export default async function globalSetup() {
  const url = testDatabaseUrl();
  await runMigrations(url);
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    const db = drizzle(pool, { schema });
    await seedDemoData(db);
    await db.insert(schema.sites).values(E2E_SITE);
  } finally {
    await pool.end();
  }
}
