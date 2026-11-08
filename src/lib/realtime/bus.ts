import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import type { RealtimeBus } from "./events";
import { PostgresBus } from "./postgres-bus";

const globalForBus = globalThis as unknown as { livechatBus?: RealtimeBus };

export function realtime(): RealtimeBus {
  globalForBus.livechatBus ??= new PostgresBus((channel, payload) =>
    getDb().execute(sql`select pg_notify(${channel}, ${payload})`),
  );
  return globalForBus.livechatBus;
}

/** Swap the bus implementation (used by tests). */
export function setRealtimeBus(bus: RealtimeBus) {
  globalForBus.livechatBus = bus;
}
