import { runMigrations } from "../../src/db/migrator";
import { testDatabaseUrl } from "../test-database";

export default async function setup() {
  await runMigrations(testDatabaseUrl());
}
