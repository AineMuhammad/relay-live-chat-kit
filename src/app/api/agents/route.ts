import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { requireAdmin, requireAgent } from "@/lib/auth/current-agent";
import { parseBody, route } from "@/lib/http";
import { agentCreateInput } from "@/lib/validation";
import { createAgent, listAgents } from "@/server/agents";

export const GET = route(async () => {
  await requireAgent();
  return NextResponse.json({ agents: await listAgents(getDb()) });
});

export const POST = route(async (request: Request) => {
  await requireAdmin();
  const input = await parseBody(request, agentCreateInput);
  return NextResponse.json({ agent: await createAgent(getDb(), input) }, { status: 201 });
});
