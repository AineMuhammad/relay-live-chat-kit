import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { requireAgent } from "@/lib/auth/current-agent";
import { parseBody, route } from "@/lib/http";
import { idParam } from "@/lib/params";
import { cannedReplyUpdateInput } from "@/lib/validation";
import { deleteCannedReply, updateCannedReply } from "@/server/canned";

export const PATCH = route(async (request: Request, ctx: RouteContext<"/api/canned/[id]">) => {
  await requireAgent();
  const id = await idParam(ctx);
  const input = await parseBody(request, cannedReplyUpdateInput);
  return NextResponse.json({ reply: await updateCannedReply(getDb(), id, input) });
});

export const DELETE = route(async (_request: Request, ctx: RouteContext<"/api/canned/[id]">) => {
  await requireAgent();
  await deleteCannedReply(getDb(), await idParam(ctx));
  return new Response(null, { status: 204 });
});
