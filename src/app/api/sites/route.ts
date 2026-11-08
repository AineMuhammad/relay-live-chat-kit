import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { requireAdmin, requireAgent } from "@/lib/auth/current-agent";
import { parseBody, route } from "@/lib/http";
import { siteInput } from "@/lib/validation";
import { createSite, listSites } from "@/server/sites";

export const GET = route(async () => {
  await requireAgent();
  return NextResponse.json({ sites: await listSites(getDb()) });
});

export const POST = route(async (request: Request) => {
  await requireAdmin();
  const input = await parseBody(request, siteInput);
  return NextResponse.json({ site: await createSite(getDb(), input) }, { status: 201 });
});
