import { getDb } from "@/db/client";
import { parseWith, unauthorized } from "@/lib/http";
import { realtime } from "@/lib/realtime/bus";
import { sseResponse } from "@/lib/realtime/sse";
import { widgetStreamQuery } from "@/lib/validation";
import { listMessages } from "@/server/messages";
import { findConversationForVisitor, findVisitor } from "@/server/visitors";
import { widgetPreflight, widgetRoute } from "@/server/widget-auth";

export const maxDuration = 300;
export const OPTIONS = widgetPreflight;

/** Missed-notification insurance: a cheap re-read in case a NOTIFY was lost during a listener reconnect. */
const RESYNC_INTERVAL_MS = 20_000;

export const GET = widgetRoute(async (request, { site, headers }) => {
  const query = parseWith(widgetStreamQuery, Object.fromEntries(new URL(request.url).searchParams));
  const db = getDb();
  const visitor = await findVisitor(db, site.id, query.token);
  if (!visitor) throw unauthorized();
  const resumeFrom = Math.max(query.after, Number(request.headers.get("last-event-id")) || 0);

  return sseResponse(
    request,
    async (channel) => {
      let cursor = resumeFrom;
      let conversationId: string | null = null;
      let queue = Promise.resolve();

      // Serialised so each message is sent exactly once and in seq order.
      const flush = () => {
        queue = queue
          .then(async () => {
            if (channel.signal.aborted) return;
            conversationId ??= (await findConversationForVisitor(db, visitor.id))?.id ?? null;
            if (!conversationId) return;
            for (const message of await listMessages(db, conversationId, { afterSeq: cursor })) {
              channel.send({ event: "message", id: message.seq, data: message });
              cursor = message.seq;
            }
          })
          .catch((error) => console.error("[widget-stream]", error));
      };

      const unsubscribe = realtime().subscribe((event) => {
        if (event.visitorId !== visitor.id) return;
        if (event.type === "message") flush();
        if (event.type === "typing" && event.who === "agent") channel.send({ event: "typing", data: { name: event.name } });
      });
      await realtime().ready();
      flush();
      const resync = setInterval(flush, RESYNC_INTERVAL_MS);

      return () => {
        unsubscribe();
        clearInterval(resync);
      };
    },
    { headers },
  );
});
