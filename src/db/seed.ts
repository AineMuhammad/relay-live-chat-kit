import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { DEMO_PASSWORD, DEMO_SITE_KEYS, seedDemoData } from "./seed-data";

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed with NODE_ENV=production");
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");

  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    await seedDemoData(drizzle(pool, { schema }));
  } finally {
    await pool.end();
  }

  console.log(`✓ demo data loaded
  Sign in:    maya@demo.dev (admin), leo@demo.dev, priya@demo.dev
  Password:   ${DEMO_PASSWORD}
  Site keys:  ${Object.values(DEMO_SITE_KEYS).join(", ")}
  Try it:     http://localhost:3000/demo`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
