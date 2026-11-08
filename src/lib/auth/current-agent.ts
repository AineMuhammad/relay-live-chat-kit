import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/db/client";
import { agents, type Agent } from "@/db/schema";
import { forbidden, unauthorized } from "@/lib/http";
import { readSessionToken, SESSION_COOKIE } from "./session";

async function getCurrentAgent(): Promise<Agent | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const agentId = await readSessionToken(token);
  if (!agentId) return null;
  const [agent] = await getDb().select().from(agents).where(eq(agents.id, agentId)).limit(1);
  return agent ?? null;
}

export async function requireAgent(): Promise<Agent> {
  const agent = await getCurrentAgent();
  if (!agent) throw unauthorized();
  return agent;
}

export async function requireAdmin(): Promise<Agent> {
  const agent = await requireAgent();
  if (agent.role !== "admin") throw forbidden("Only admins can do that");
  return agent;
}
