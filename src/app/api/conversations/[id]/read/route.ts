import { getDb } from "@/db/client";
import { requireAgent } from "@/lib/auth/current-agent";
import { route } from "@/lib/http";
import { idParam } from "@/lib/params";
import { markConversationRead } from "@/server/conversations";

export const POST = route(async (_request: Request, ctx: RouteContext<"/api/conversations/[id]/read">) => {
  await requireAgent();
  await markConversationRead(getDb(), await idParam(ctx));
  return new Response(null, { status: 204 });
});
