import { getDb } from "@/db/client";
import { requireAgent } from "@/lib/auth/current-agent";
import { route } from "@/lib/http";
import { realtime } from "@/lib/realtime/bus";
import type { RealtimeEvent } from "@/lib/realtime/events";
import { sseResponse, type SseChannel } from "@/lib/realtime/sse";
import { getConversationSummary } from "@/server/conversations";
import { getMessageBySeq } from "@/server/messages";
import { recordAgentPresence } from "@/server/notifications";

export const maxDuration = 300;

const PRESENCE_INTERVAL_MS = 20_000;

/** One stream per dashboard tab: inbox updates, messages and typing for every conversation. */
export const GET = route(async (request: Request) => {
  const agent = await requireAgent();
  const db = getDb();

  async function forward(event: RealtimeEvent, channel: SseChannel) {
    if (event.type === "typing") {
      if (event.agentId === agent.id) return;
      channel.send({ event: "typing", data: { conversationId: event.conversationId, who: event.who, name: event.name } });
      return;
    }
    const conversation = await getConversationSummary(db, event.conversationId);
    if (!conversation) return;
    if (event.type === "message") {
      const message = await getMessageBySeq(db, event.conversationId, event.seq);
      if (message) channel.send({ event: "message", data: { conversation, message } });
    } else {
      channel.send({ event: "conversation", data: { conversation } });
    }
  }

  return sseResponse(request, async (channel) => {
    const touch = () => recordAgentPresence(db, agent.id).catch((e) => console.error("[presence]", e));
    await touch();
    const presence = setInterval(touch, PRESENCE_INTERVAL_MS);

    let queue = Promise.resolve();
    const unsubscribe = realtime().subscribe((event) => {
      queue = queue.then(() => forward(event, channel)).catch((e) => console.error("[agent-stream]", e));
    });
    await realtime().ready();
    channel.send({ event: "ready", data: {} });

    return () => {
      unsubscribe();
      clearInterval(presence);
    };
  });
});
