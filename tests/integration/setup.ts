import { afterAll, beforeEach } from "vitest";
import { testDatabaseUrl } from "../test-database";

process.env.DATABASE_URL = testDatabaseUrl();
process.env.AUTH_SECRET = "integration-test-secret-0123456789abcdef";
process.env.RESEND_API_KEY = "";

const { closeDb } = await import("@/db/client");
const { setRealtimeBus } = await import("@/lib/realtime/bus");
const { MemoryBus, resetDatabase } = await import("./helpers");

const bus = new MemoryBus();
setRealtimeBus(bus);

beforeEach(async () => {
  bus.events.length = 0;
  await resetDatabase();
});

afterAll(async () => {
  await closeDb();
});
