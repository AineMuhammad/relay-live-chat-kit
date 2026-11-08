import "dotenv/config";
import { runMigrations } from "./migrator";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

runMigrations(url)
  .then(() => console.log("✓ migrations applied"))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
