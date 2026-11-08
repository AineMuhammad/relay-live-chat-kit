import { and, asc, eq, gt, sql } from "drizzle-orm";
import type { Database } from "@/db/client";
import { agents, conversations, messages, visitors, type Conversation } from "@/db/schema";
import { notFound } from "@/lib/http";
import type { ChatMessage, MessageAuthor } from "@/shared/types";

const PREVIEW_LENGTH = 140;

interface AppendMessageInput {
  conversationId: string;
  author: MessageAuthor;
  body: string;
  agentId?: string | null;
  clientId?: string | null;
}

interface AppendMessageResult {
  message: ChatMessage;
  conversation: Conversation;
  /** False when the clientId was already used, i.e. this was a retried send. */
  created: boolean;
  reopened: boolean;
}

/**
 * Appends a message with the next per-conversation sequence number.
 * `SELECT … FOR UPDATE` on the conversation row serialises concurrent writers, so seqs are
 * gap-free and commit in order — readers can page with `seq > cursor` without missing rows.
 */
export async function appendMessage(db: Database, input: AppendMessageInput): Promise<AppendMessageResult> {
  return db.transaction(async (tx) => {
    const [conversation] = await tx
      .select()
      .from(conversations)
      .where(eq(conversations.id, input.conversationId))
      .for("update");
    if (!conversation) throw notFound("Conversation not found");

    if (input.clientId) {
      const [existing] = await tx
        .select({ id: messages.id })
        .from(messages)
        .where(and(eq(messages.conversationId, conversation.id), eq(messages.clientId, input.clientId)));
      if (existing) {
        const message = await getMessageById(tx, existing.id);
        return { message, conversation, created: false, reopened: false };
      }
    }

    const seq = conversation.lastSeq + 1;
    const fromVisitor = input.author === "visitor";
    const reopened = fromVisitor && conversation.status === "closed";

    const [updated] = await tx
      .update(conversations)
      .set({
        lastSeq: seq,
        lastMessageAt: sql`now()`,
        ...(input.author !== "system" && { lastMessagePreview: input.body.slice(0, PREVIEW_LENGTH) }),
        ...(fromVisitor && { unreadCount: sql`${conversations.unreadCount} + 1` }),
        ...(input.author === "agent" && { unreadCount: 0 }),
        ...(reopened && { status: "open" as const, closedAt: null }),
      })
      .where(eq(conversations.id, conversation.id))
      .returning();

    const [inserted] = await tx
      .insert(messages)
      .values({
        conversationId: conversation.id,
        seq,
        author: input.author,
        agentId: input.agentId ?? null,
        body: input.body,
        clientId: input.clientId ?? null,
      })
      .returning({ id: messages.id });

    const message = await getMessageById(tx, inserted.id);
    return { message, conversation: updated, created: true, reopened };
  });
}

type Reader = Pick<Database, "select">;

const messageColumns = {
  id: messages.id,
  seq: messages.seq,
  author: messages.author,
  body: messages.body,
  clientId: messages.clientId,
  createdAt: messages.createdAt,
  agentName: agents.name,
  visitorName: visitors.displayName,
};

function selectMessages(db: Reader) {
  return db
    .select(messageColumns)
    .from(messages)
    .innerJoin(conversations, eq(conversations.id, messages.conversationId))
    .innerJoin(visitors, eq(visitors.id, conversations.visitorId))
    .leftJoin(agents, eq(agents.id, messages.agentId));
}

type MessageRow = {
  id: string;
  seq: number;
  author: MessageAuthor;
  body: string;
  clientId: string | null;
  createdAt: Date;
  agentName: string | null;
  visitorName: string;
};

function toChatMessage(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    seq: row.seq,
    author: row.author,
    authorName: row.author === "agent" ? row.agentName : row.author === "visitor" ? row.visitorName : null,
    body: row.body,
    clientId: row.clientId,
    createdAt: row.createdAt.toISOString(),
  };
}

async function getMessageById(db: Reader, id: string): Promise<ChatMessage> {
  const [row] = await selectMessages(db).where(eq(messages.id, id));
  return toChatMessage(row);
}

export async function getMessageBySeq(db: Database, conversationId: string, seq: number): Promise<ChatMessage | null> {
  const [row] = await selectMessages(db).where(and(eq(messages.conversationId, conversationId), eq(messages.seq, seq)));
  return row ? toChatMessage(row) : null;
}

export async function listMessages(
  db: Database,
  conversationId: string,
  { afterSeq = 0, limit = 500 }: { afterSeq?: number; limit?: number } = {},
): Promise<ChatMessage[]> {
  const rows = await selectMessages(db)
    .where(and(eq(messages.conversationId, conversationId), gt(messages.seq, afterSeq)))
    .orderBy(asc(messages.seq))
    .limit(limit);
  return rows.map(toChatMessage);
}
