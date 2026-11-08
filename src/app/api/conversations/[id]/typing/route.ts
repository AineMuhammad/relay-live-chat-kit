import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { conversations } from "@/db/schema";
import { requireAgent } from "@/lib/auth/current-agent";
import { notFound, route } from "@/lib/http";
import { idParam } from "@/lib/params";
import { realtime } from "@/lib/realtime/bus";

export const POST = route(async (_request: Request, ctx: RouteContext<"/api/conversations/[id]/typing">) => {
  const agent = await requireAgent();
  const conversationId = await idParam(ctx);
  const [conversation] = await getDb()
    .select({ visitorId: conversations.visitorId })
    .from(conversations)
    .where(eq(conversations.id, conversationId));
  if (!conversation) throw notFound();
  await realtime().publish({
    type: "typing",
    conversationId,
    visitorId: conversation.visitorId,
    who: "agent",
    name: agent.name,
    agentId: agent.id,
  });
  return new Response(null, { status: 204 });
});
