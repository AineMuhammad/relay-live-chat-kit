import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { requireAgent } from "@/lib/auth/current-agent";
import { parseBody, route } from "@/lib/http";
import { profileUpdateInput } from "@/lib/validation";
import { updateProfile } from "@/server/agents";

export const PATCH = route(async (request: Request) => {
  const agent = await requireAgent();
  const input = await parseBody(request, profileUpdateInput);
  return NextResponse.json({ agent: await updateProfile(getDb(), agent.id, input) });
});
