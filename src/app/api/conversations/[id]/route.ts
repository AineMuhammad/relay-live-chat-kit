import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { requireAgent } from "@/lib/auth/current-agent";
import { parseBody, route } from "@/lib/http";
import { idParam } from "@/lib/params";
import { conversationUpdateInput } from "@/lib/validation";
import { getConversationDetail, updateConversation } from "@/server/conversations";

export const GET = route(async (_request: Request, ctx: RouteContext<"/api/conversations/[id]">) => {
  await requireAgent();
  return NextResponse.json(await getConversationDetail(getDb(), await idParam(ctx)));
});

export const PATCH = route(async (request: Request, ctx: RouteContext<"/api/conversations/[id]">) => {
  const agent = await requireAgent();
  const id = await idParam(ctx);
  const input = await parseBody(request, conversationUpdateInput);
  return NextResponse.json({ conversation: await updateConversation(getDb(), id, input, agent) });
});
