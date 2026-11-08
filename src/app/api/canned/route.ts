import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { requireAgent } from "@/lib/auth/current-agent";
import { parseBody, route } from "@/lib/http";
import { cannedReplyInput } from "@/lib/validation";
import { createCannedReply, listCannedReplies } from "@/server/canned";

export const GET = route(async () => {
  await requireAgent();
  return NextResponse.json({ replies: await listCannedReplies(getDb()) });
});

export const POST = route(async (request: Request) => {
  await requireAgent();
  const input = await parseBody(request, cannedReplyInput);
  return NextResponse.json({ reply: await createCannedReply(getDb(), input) }, { status: 201 });
});
