import { Client } from "pg";
import { serverEnv } from "@/lib/env";
import type { RealtimeBus, RealtimeEvent, RealtimeHandler } from "./events";

const CHANNEL = "livechat_events";
const RECONNECT_DELAY_MS = 1000;

/**
 * Fans events out across every server instance with Postgres LISTEN/NOTIFY.
 * Each instance holds one listening connection and dispatches to its in-process subscribers.
 * Payloads are tiny (ids and a seq); subscribers read the actual rows from the database.
 */
export class PostgresBus implements RealtimeBus {
  private readonly handlers = new Set<RealtimeHandler>();
  private client: Client | null = null;
  private connecting: Promise<void> | null = null;

  constructor(private readonly publisher: (channel: string, payload: string) => Promise<unknown>) {}

  async publish(event: RealtimeEvent): Promise<void> {
    await this.publisher(CHANNEL, JSON.stringify(event));
  }

  subscribe(handler: RealtimeHandler): () => void {
    this.handlers.add(handler);
    void this.ready().catch((error) => console.error("[realtime] listen failed", error));
    return () => this.handlers.delete(handler);
  }

  ready(): Promise<void> {
    if (this.client) return Promise.resolve();
    this.connecting ??= this.connect().finally(() => (this.connecting = null));
    return this.connecting;
  }

  private async connect(): Promise<void> {
    const env = serverEnv();
    const client = new Client({ connectionString: env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL });
    client.on("notification", (msg) => {
      if (msg.channel !== CHANNEL || !msg.payload) return;
      const event = JSON.parse(msg.payload) as RealtimeEvent;
      for (const handler of this.handlers) handler(event);
    });
    const reset = () => {
      if (this.client !== client) return;
      this.client = null;
      client.end().catch(() => undefined);
      if (this.handlers.size > 0) setTimeout(() => void this.ready().catch(() => undefined), RECONNECT_DELAY_MS);
    };
    client.on("error", reset);
    client.on("end", reset);
    await client.connect();
    await client.query(`LISTEN ${CHANNEL}`);
    this.client = client;
  }
}
