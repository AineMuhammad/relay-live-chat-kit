import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { agents, sites } from "@/db/schema";
import { realtime } from "@/lib/realtime/bus";
import type { RealtimeBus, RealtimeEvent, RealtimeHandler } from "@/lib/realtime/events";
import { createVisitor, getOrCreateConversation } from "@/server/visitors";

/** In-process bus that records every published event. */
export class MemoryBus implements RealtimeBus {
  readonly events: RealtimeEvent[] = [];
  private handlers = new Set<RealtimeHandler>();
  async publish(event: RealtimeEvent) {
    this.events.push(event);
    this.handlers.forEach((h) => h(event));
  }
  subscribe(handler: RealtimeHandler) {
    this.handlers.add(handler);
    return () => void this.handlers.delete(handler);
  }
  async ready() {}
}

/** Events published during the current test (the setup file installs a MemoryBus). */
export const publishedEvents = () => (realtime() as MemoryBus).events;

export async function resetDatabase() {
  await getDb().execute(sql`TRUNCATE messages, conversations, visitors, canned_replies, sites, agents CASCADE`);
}

let counter = 0;

export async function createSite(overrides: Partial<typeof sites.$inferInsert> = {}) {
  const [site] = await getDb()
    .insert(sites)
    .values({ name: "Test site", publicKey: `lc_test_${++counter}`, allowedOrigins: ["https://shop.example.com"], ...overrides })
    .returning();
  return site;
}

export async function createAgent(overrides: Partial<typeof agents.$inferInsert> = {}) {
  const n = ++counter;
  const [agent] = await getDb()
    .insert(agents)
    .values({ name: `Agent ${n}`, email: `agent${n}@test.dev`, passwordHash: "x", ...overrides })
    .returning();
  return agent;
}

export async function createConversation(siteId?: string) {
  const site = siteId ? { id: siteId } : await createSite();
  const { visitor, token } = await createVisitor(getDb(), site.id, {});
  const { conversation } = await getOrCreateConversation(getDb(), visitor);
  return { visitor, token, conversation, siteId: site.id };
}
