import { describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { listConversations, markConversationRead, updateConversation } from "@/server/conversations";
import { appendMessage, listMessages } from "@/server/messages";
import { createAgent, createConversation, createSite, publishedEvents } from "./helpers";

const defaults = { status: "open" as const, assignee: "all" as const };

async function withMessage(siteId?: string, body = "Hello") {
  const created = await createConversation(siteId);
  await appendMessage(getDb(), { conversationId: created.conversation.id, author: "visitor", body });
  return created;
}

describe("inbox", () => {
  it("lists only conversations with messages, newest first", async () => {
    const agent = await createAgent();
    await createConversation();
    const older = await withMessage(undefined, "first");
    const newer = await withMessage(undefined, "second");
    const list = await listConversations(getDb(), defaults, agent);
    expect(list.map((c) => c.id)).toEqual([newer.conversation.id, older.conversation.id]);
  });

  it("filters by assignee, site, status and search", async () => {
    const db = getDb();
    const me = await createAgent();
    const siteA = await createSite();
    const siteB = await createSite();
    const mine = await withMessage(siteA.id, "refund please");
    const unassigned = await withMessage(siteB.id, "shipping question");
    await updateConversation(db, mine.conversation.id, { assigneeId: me.id }, me);

    const ids = async (filters: Parameters<typeof listConversations>[1]) => (await listConversations(db, filters, me)).map((c) => c.id);
    expect(await ids({ ...defaults, assignee: "me" })).toEqual([mine.conversation.id]);
    expect(await ids({ ...defaults, assignee: "unassigned" })).toEqual([unassigned.conversation.id]);
    expect(await ids({ ...defaults, siteId: siteB.id })).toEqual([unassigned.conversation.id]);
    expect(await ids({ ...defaults, q: "refund" })).toEqual([mine.conversation.id]);
    expect(await ids({ ...defaults, q: "100%_" })).toEqual([]);

    await updateConversation(db, unassigned.conversation.id, { status: "closed" }, me);
    expect(await ids({ ...defaults, status: "closed" })).toEqual([unassigned.conversation.id]);
  });

  it("records a system message and publishes events when a conversation is closed", async () => {
    const db = getDb();
    const agent = await createAgent({ name: "Maya" });
    const { conversation } = await withMessage();

    const updated = await updateConversation(db, conversation.id, { status: "closed" }, agent);
    expect(updated.status).toBe("closed");
    const messages = await listMessages(db, conversation.id);
    expect(messages.at(-1)).toMatchObject({ author: "system", body: "Maya closed the conversation", seq: 2 });
    expect(publishedEvents().map((e) => e.type)).toEqual(["message", "conversation"]);
  });

  it("rejects assignment to an unknown agent", async () => {
    const agent = await createAgent();
    const { conversation } = await withMessage();
    await expect(
      updateConversation(getDb(), conversation.id, { assigneeId: "00000000-0000-4000-8000-000000000000" }, agent),
    ).rejects.toThrow("That agent does not exist");
  });

  it("clears the unread counter when an agent reads the thread", async () => {
    const agent = await createAgent();
    const { conversation } = await withMessage();
    await markConversationRead(getDb(), conversation.id);
    const [summary] = await listConversations(getDb(), defaults, agent);
    expect(summary.unreadCount).toBe(0);
  });
});
