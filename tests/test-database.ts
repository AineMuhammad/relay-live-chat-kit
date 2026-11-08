import "dotenv/config";

/**
 * Tests must never touch a real database: the URL has to come from TEST_DATABASE_URL and
 * name a database ending in "_test".
 */
export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL is not set (see .env.example)");
  const name = new URL(url).pathname.slice(1);
  if (!name.endsWith("_test")) throw new Error(`Refusing to run tests against "${name}": database name must end in _test`);
  return url;
}
