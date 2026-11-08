import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { requireAdmin } from "@/lib/auth/current-agent";
import { route } from "@/lib/http";
import { idParam } from "@/lib/params";
import { rotateSiteKey } from "@/server/sites";

export const POST = route(async (_request: Request, ctx: RouteContext<"/api/sites/[id]/rotate-key">) => {
  await requireAdmin();
  return NextResponse.json({ site: await rotateSiteKey(getDb(), await idParam(ctx)) });
});
