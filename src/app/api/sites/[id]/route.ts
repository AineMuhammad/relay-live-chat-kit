import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { requireAdmin } from "@/lib/auth/current-agent";
import { parseBody, route } from "@/lib/http";
import { idParam } from "@/lib/params";
import { siteUpdateInput } from "@/lib/validation";
import { deleteSite, updateSite } from "@/server/sites";

export const PATCH = route(async (request: Request, ctx: RouteContext<"/api/sites/[id]">) => {
  await requireAdmin();
  const id = await idParam(ctx);
  const input = await parseBody(request, siteUpdateInput);
  return NextResponse.json({ site: await updateSite(getDb(), id, input) });
});

export const DELETE = route(async (_request: Request, ctx: RouteContext<"/api/sites/[id]">) => {
  await requireAdmin();
  await deleteSite(getDb(), await idParam(ctx));
  return new Response(null, { status: 204 });
});
