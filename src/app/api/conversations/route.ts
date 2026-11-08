import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { requireAgent } from "@/lib/auth/current-agent";
import { parseWith, route } from "@/lib/http";
import { conversationListQuery } from "@/lib/validation";
import { listConversations } from "@/server/conversations";

export const GET = route(async (request: Request) => {
  const agent = await requireAgent();
  const filters = parseWith(conversationListQuery, Object.fromEntries(new URL(request.url).searchParams));
  return NextResponse.json({ conversations: await listConversations(getDb(), filters, agent) });
});
