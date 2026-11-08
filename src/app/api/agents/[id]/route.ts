import { getDb } from "@/db/client";
import { requireAdmin } from "@/lib/auth/current-agent";
import { route } from "@/lib/http";
import { idParam } from "@/lib/params";
import { removeAgent } from "@/server/agents";

export const DELETE = route(async (_request: Request, ctx: RouteContext<"/api/agents/[id]">) => {
  const admin = await requireAdmin();
  await removeAgent(getDb(), admin, await idParam(ctx));
  return new Response(null, { status: 204 });
});
