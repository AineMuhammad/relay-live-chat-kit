import { NextResponse } from "next/server";
import { requireAgent } from "@/lib/auth/current-agent";
import { route } from "@/lib/http";
import { toPublicAgent } from "@/server/agents";

export const GET = route(async () => NextResponse.json({ agent: toPublicAgent(await requireAgent()) }));
