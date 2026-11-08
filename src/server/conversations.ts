import { and, desc, eq, ilike, isNull, or, sql, type SQL } from "drizzle-orm";
import type { z } from "zod";
import type { Database } from "@/db/client";
import { agents, conversations, sites, visitors, type Agent } from "@/db/schema";
import { badRequest, notFound } from "@/lib/http";
import { realtime } from "@/lib/realtime/bus";
import type { conversationListQuery, conversationUpdateInput } from "@/lib/validation";
import { appendMessage, listMessages } from "./messages";

export interface ConversationSummary {
  id: string;
  status: "open" | "closed";
  site: { id: string; name: string; color: string };
  visitor: { id: string; name: string; lastPageUrl: string | null; userAgent: string | null; lastSeenAt: string };
  assignee: { id: string; name: string } | null;
  lastMessageAt: string;
  lastMessagePreview: string;
  unreadCount: number;
  lastSeq: number;
  createdAt: string;
}

function selectSummaries(db: Database) {
  return db
    .select({
      conversation: conversations,
      site: { id: sites.id, name: sites.name, color: sites.color },
      visitor: visitors,
      assignee: { id: agents.id, name: agents.name },
    })
    .from(conversations)
    .innerJoin(sites, eq(sites.id, conversations.siteId))
    .innerJoin(visitors, eq(visitors.id, conversations.visitorId))
    .leftJoin(agents, eq(agents.id, conversations.assigneeId));
}

type SummaryRow = Awaited<ReturnType<ReturnType<typeof selectSummaries>["execute"]>>[number];

function toSummary({ conversation: c, site, visitor, assignee }: SummaryRow): ConversationSummary {
  return {
    id: c.id,
    status: c.status,
    site,
    visitor: {
      id: visitor.id,
      name: visitor.displayName,
      lastPageUrl: visitor.lastPageUrl,
      userAgent: visitor.userAgent,
      lastSeenAt: visitor.lastSeenAt.toISOString(),
    },
    assignee: assignee?.id ? { id: assignee.id, name: assignee.name } : null,
    lastMessageAt: c.lastMessageAt.toISOString(),
    lastMessagePreview: c.lastMessagePreview,
    unreadCount: c.unreadCount,
    lastSeq: c.lastSeq,
    createdAt: c.createdAt.toISOString(),
  };
}

export async function listConversations(
  db: Database,
  filters: z.infer<typeof conversationListQuery>,
  agent: Agent,
): Promise<ConversationSummary[]> {
  const where: SQL[] = [eq(conversations.status, filters.status), sql`${conversations.lastSeq} > 0`];
  if (filters.assignee === "me") where.push(eq(conversations.assigneeId, agent.id));
  if (filters.assignee === "unassigned") where.push(isNull(conversations.assigneeId));
  if (filters.siteId) where.push(eq(conversations.siteId, filters.siteId));
  if (filters.q) {
    const term = `%${filters.q.replace(/[%_\\]/g, "\\$&")}%`;
    where.push(or(ilike(visitors.displayName, term), ilike(conversations.lastMessagePreview, term))!);
  }
  const rows = await selectSummaries(db)
    .where(and(...where))
    .orderBy(desc(conversations.lastMessageAt))
    .limit(200);
  return rows.map(toSummary);
}

export async function getConversationSummary(db: Database, id: string): Promise<ConversationSummary | null> {
  const [row] = await selectSummaries(db).where(eq(conversations.id, id)).limit(1);
  return row ? toSummary(row) : null;
}

export async function getConversationDetail(db: Database, id: string) {
  const conversation = await getConversationSummary(db, id);
  if (!conversation) throw notFound("Conversation not found");
  return { conversation, messages: await listMessages(db, id) };
}

export async function updateConversation(
  db: Database,
  id: string,
  input: z.infer<typeof conversationUpdateInput>,
  actor: Agent,
): Promise<ConversationSummary> {
  const before = await getConversationSummary(db, id);
  if (!before) throw notFound("Conversation not found");

  if (input.assigneeId) {
    const [assignee] = await db.select({ id: agents.id }).from(agents).where(eq(agents.id, input.assigneeId));
    if (!assignee) throw badRequest("That agent does not exist");
  }

  await db
    .update(conversations)
    .set({
      ...(input.assigneeId !== undefined && { assigneeId: input.assigneeId }),
      ...(input.status && { status: input.status, closedAt: input.status === "closed" ? new Date() : null }),
    })
    .where(eq(conversations.id, id));

  if (input.status && input.status !== before.status) {
    const verb = input.status === "closed" ? "closed" : "reopened";
    const { message } = await appendMessage(db, {
      conversationId: id,
      author: "system",
      body: `${actor.name} ${verb} the conversation`,
    });
    await realtime().publish({ type: "message", conversationId: id, visitorId: before.visitor.id, seq: message.seq });
  }

  await realtime().publish({ type: "conversation", conversationId: id, visitorId: before.visitor.id });
  return (await getConversationSummary(db, id))!;
}

export async function markConversationRead(db: Database, id: string) {
  const [row] = await db
    .update(conversations)
    .set({ unreadCount: 0 })
    .where(eq(conversations.id, id))
    .returning({ visitorId: conversations.visitorId });
  if (!row) throw notFound("Conversation not found");
  await realtime().publish({ type: "conversation", conversationId: id, visitorId: row.visitorId });
}
