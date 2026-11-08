import { asc, eq } from "drizzle-orm";
import type { z } from "zod";
import type { Database } from "@/db/client";
import { agents, type Agent } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { badRequest, notFound } from "@/lib/http";
import type { agentCreateInput, profileUpdateInput } from "@/lib/validation";
import { isUniqueViolation } from "./db-errors";
import { isOnline } from "./notifications";

export interface PublicAgent {
  id: string;
  name: string;
  email: string;
  role: "admin" | "agent";
  emailNotifications: boolean;
  online: boolean;
}

export function toPublicAgent(agent: Agent, now = new Date()): PublicAgent {
  return {
    id: agent.id,
    name: agent.name,
    email: agent.email,
    role: agent.role,
    emailNotifications: agent.emailNotifications,
    online: isOnline(agent.lastSeenAt, now),
  };
}

// Compared against when the email is unknown, so response timing does not reveal which emails exist.
const DUMMY_HASH = "scrypt$AAAAAAAAAAAAAAAAAAAAAA$" + "A".repeat(86);

export async function authenticate(db: Database, email: string, password: string): Promise<Agent | null> {
  const [agent] = await db.select().from(agents).where(eq(agents.email, email)).limit(1);
  const ok = await verifyPassword(password, agent?.passwordHash ?? DUMMY_HASH);
  return agent && ok ? agent : null;
}

export async function listAgents(db: Database) {
  const rows = await db.select().from(agents).orderBy(asc(agents.name));
  const now = new Date();
  return rows.map((a) => toPublicAgent(a, now));
}

export async function createAgent(db: Database, input: z.infer<typeof agentCreateInput>) {
  try {
    const [agent] = await db
      .insert(agents)
      .values({ name: input.name, email: input.email, role: input.role, passwordHash: await hashPassword(input.password) })
      .returning();
    return toPublicAgent(agent);
  } catch (error) {
    if (isUniqueViolation(error)) throw badRequest("Email already in use", { email: "An agent with this email exists" });
    throw error;
  }
}

export async function updateProfile(db: Database, agentId: string, input: z.infer<typeof profileUpdateInput>) {
  const [agent] = await db.update(agents).set(input).where(eq(agents.id, agentId)).returning();
  if (!agent) throw notFound("Agent not found");
  return toPublicAgent(agent);
}

export async function removeAgent(db: Database, actor: Agent, agentId: string) {
  if (actor.id === agentId) throw badRequest("You cannot remove yourself");
  const deleted = await db.delete(agents).where(eq(agents.id, agentId)).returning({ id: agents.id });
  if (deleted.length === 0) throw notFound("Agent not found");
}
