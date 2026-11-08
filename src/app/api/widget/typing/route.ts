import { getDb } from "@/db/client";
import { parseBody, unauthorized } from "@/lib/http";
import { realtime } from "@/lib/realtime/bus";
import { widgetTypingInput } from "@/lib/validation";
import { findConversationForVisitor, findVisitor } from "@/server/visitors";
import { widgetPreflight, widgetRoute } from "@/server/widget-auth";

export const OPTIONS = widgetPreflight;

export const POST = widgetRoute(async (request, { site, headers }) => {
  const { token } = await parseBody(request, widgetTypingInput);
  const db = getDb();
  const visitor = await findVisitor(db, site.id, token);
  if (!visitor) throw unauthorized();
  const conversation = await findConversationForVisitor(db, visitor.id);
  if (conversation) {
    await realtime().publish({
      type: "typing",
      conversationId: conversation.id,
      visitorId: visitor.id,
      who: "visitor",
      name: visitor.displayName,
    });
  }
  return new Response(null, { status: 204, headers });
});
