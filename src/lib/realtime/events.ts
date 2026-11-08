export type RealtimeEvent =
  | { type: "message"; conversationId: string; visitorId: string; seq: number }
  | { type: "conversation"; conversationId: string; visitorId: string }
  | {
      type: "typing";
      conversationId: string;
      visitorId: string;
      who: "visitor" | "agent";
      name: string | null;
      agentId?: string;
    };

export type RealtimeHandler = (event: RealtimeEvent) => void;

export interface RealtimeBus {
  publish(event: RealtimeEvent): Promise<void>;
  subscribe(handler: RealtimeHandler): () => void;
  /** Resolves once the bus is receiving events, so callers can safely run catch-up queries after it. */
  ready(): Promise<void>;
}
