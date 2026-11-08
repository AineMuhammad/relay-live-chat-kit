import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { conversations } from "@/db/schema";
import { appendMessage, listMessages } from "@/server/messages";
import { createAgent, createConversation } from "./helpers";

describe("message ordering", () => {
  it("assigns gap-free, unique sequence numbers to concurrent writers", async () => {
    const db = getDb();
    const { conversation } = await createConversation();
    const agent = await createAgent();

    const results = await Promise.all(
      Array.from({ length: 40 }, (_, i) =>
        appendMessage(db, {
          conversationId: conversation.id,
          author: i % 3 === 0 ? "agent" : "visitor",
          agentId: i % 3 === 0 ? agent.id : null,
          body: `message ${i}`,
        }),
      ),
    );

    const seqs = results.map((r) => r.message.seq).sort((a, b) => a - b);
    expect(seqs).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));

    const stored = await listMessages(db, conversation.id);
    expect(stored.map((m) => m.seq)).toEqual(seqs);
    const [row] = await db.select().from(conversations).where(eq(conversations.id, conversation.id));
    expect(row.lastSeq).toBe(40);
  });

  it("returns messages in seq order after a cursor, so reconnecting clients only get what they missed", async () => {
    const db = getDb();
    const { conversation } = await createConversation();
    for (const body of ["one", "two", "three", "four", "five"]) {
      await appendMessage(db, { conversationId: conversation.id, author: "visitor", body });
    }

    const missed = await listMessages(db, conversation.id, { afterSeq: 2 });
    expect(missed.map((m) => [m.seq, m.body])).toEqual([
      [3, "three"],
      [4, "four"],
      [5, "five"],
    ]);
    expect(await listMessages(db, conversation.id, { afterSeq: 5 })).toEqual([]);
  });

  it("treats a retried send with the same clientId as the same message", async () => {
    const db = getDb();
    const { conversation } = await createConversation();
    const send = () => appendMessage(db, { conversationId: conversation.id, author: "visitor", body: "hi", clientId: "client-123456" });

    const [a, b] = await Promise.all([send(), send()]);
    expect([a.created, b.created].sort()).toEqual([false, true]);
    expect(a.message.id).toBe(b.message.id);
    expect(await listMessages(db, conversation.id)).toHaveLength(1);
  });

  it("keeps ordering across conversations independent", async () => {
    const db = getDb();
    const first = await createConversation();
    const second = await createConversation(first.siteId);
    await appendMessage(db, { conversationId: first.conversation.id, author: "visitor", body: "a" });
    await appendMessage(db, { conversationId: second.conversation.id, author: "visitor", body: "b" });
    const third = await appendMessage(db, { conversationId: first.conversation.id, author: "visitor", body: "c" });
    expect(third.message.seq).toBe(2);
  });

  it("reopens a closed conversation when the visitor writes, and tracks unread counts", async () => {
    const db = getDb();
    const { conversation } = await createConversation();
    await db.update(conversations).set({ status: "closed", closedAt: new Date() }).where(eq(conversations.id, conversation.id));

    const visitorMessage = await appendMessage(db, { conversationId: conversation.id, author: "visitor", body: "Still there?" });
    expect(visitorMessage.reopened).toBe(true);
    expect(visitorMessage.conversation.status).toBe("open");
    expect(visitorMessage.conversation.unreadCount).toBe(1);
    expect(visitorMessage.conversation.lastMessagePreview).toBe("Still there?");

    const agent = await createAgent();
    const reply = await appendMessage(db, { conversationId: conversation.id, author: "agent", agentId: agent.id, body: "Yes!" });
    expect(reply.conversation.unreadCount).toBe(0);
    expect(reply.message.authorName).toBe(agent.name);
  });
});
