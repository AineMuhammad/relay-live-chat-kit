import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { requireAgent } from "@/lib/auth/current-agent";
import { parseBody, route } from "@/lib/http";
import { idParam } from "@/lib/params";
import { realtime } from "@/lib/realtime/bus";
import { agentMessageInput } from "@/lib/validation";
import { appendMessage } from "@/server/messages";

export const POST = route(async (request: Request, ctx: RouteContext<"/api/conversations/[id]/messages">) => {
  const agent = await requireAgent();
  const conversationId = await idParam(ctx);
  const { body, clientId } = await parseBody(request, agentMessageInput);
  const db = getDb();

  const result = await appendMessage(db, { conversationId, author: "agent", agentId: agent.id, body, clientId });
  if (result.created) {
    await realtime().publish({
      type: "message",
      conversationId,
      visitorId: result.conversation.visitorId,
      seq: result.message.seq,
    });
  }
  return NextResponse.json({ message: result.message }, { status: result.created ? 201 : 200 });
});
