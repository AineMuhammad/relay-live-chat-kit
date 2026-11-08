import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { conversations } from "@/db/schema";
import type { EmailMessage } from "@/lib/email";
import { appendMessage } from "@/server/messages";
import { NOTIFY_COOLDOWN_MS, notifyOfflineAgents } from "@/server/notifications";
import { createAgent, createConversation } from "./helpers";

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000);

async function conversationWithMessage(assigneeId?: string) {
  const { conversation } = await createConversation();
  if (assigneeId) await getDb().update(conversations).set({ assigneeId }).where(eq(conversations.id, conversation.id));
  await appendMessage(getDb(), { conversationId: conversation.id, author: "visitor", body: "Where is my order?" });
  return conversation;
}

describe("offline email notifications", () => {
  it("emails every offline agent about an unassigned conversation", async () => {
    await createAgent({ email: "a@test.dev", lastSeenAt: minutesAgo(30) });
    await createAgent({ email: "b@test.dev", lastSeenAt: null });
    const conversation = await conversationWithMessage();
    const send = vi.fn<(m: EmailMessage) => Promise<void>>().mockResolvedValue();

    const sentTo = await notifyOfflineAgents(getDb(), conversation.id, send);

    expect(sentTo.sort()).toEqual(["a@test.dev", "b@test.dev"]);
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0][0].text).toContain("Where is my order?");
    expect(send.mock.calls[0][0].text).toContain(`/inbox?c=${conversation.id}`);
  });

  it("stays quiet while any agent is online to pick up an unassigned chat", async () => {
    await createAgent({ lastSeenAt: new Date() });
    await createAgent({ lastSeenAt: minutesAgo(30) });
    const conversation = await conversationWithMessage();
    const send = vi.fn().mockResolvedValue(undefined);
    expect(await notifyOfflineAgents(getDb(), conversation.id, send)).toEqual([]);
    expect(send).not.toHaveBeenCalled();
  });

  it("only emails the assignee, and only when they are offline", async () => {
    const assignee = await createAgent({ email: "owner@test.dev", lastSeenAt: minutesAgo(5) });
    await createAgent({ email: "other@test.dev", lastSeenAt: minutesAgo(5) });
    const conversation = await conversationWithMessage(assignee.id);
    const send = vi.fn().mockResolvedValue(undefined);
    expect(await notifyOfflineAgents(getDb(), conversation.id, send)).toEqual(["owner@test.dev"]);

    const online = await createAgent({ lastSeenAt: new Date() });
    const second = await conversationWithMessage(online.id);
    expect(await notifyOfflineAgents(getDb(), second.id, send)).toEqual([]);
  });

  it("respects the per-agent email preference", async () => {
    await createAgent({ email: "muted@test.dev", emailNotifications: false });
    await createAgent({ email: "loud@test.dev" });
    const conversation = await conversationWithMessage();
    expect(await notifyOfflineAgents(getDb(), conversation.id, vi.fn().mockResolvedValue(undefined))).toEqual(["loud@test.dev"]);
  });

  it("sends at most one email per conversation within the cooldown, even under concurrency", async () => {
    await createAgent({ email: "a@test.dev" });
    const conversation = await conversationWithMessage();
    const send = vi.fn().mockResolvedValue(undefined);
    const now = new Date();

    const results = await Promise.all([1, 2, 3].map(() => notifyOfflineAgents(getDb(), conversation.id, send, now)));
    expect(results.filter((r) => r.length > 0)).toHaveLength(1);

    const later = new Date(now.getTime() + NOTIFY_COOLDOWN_MS + 1000);
    expect(await notifyOfflineAgents(getDb(), conversation.id, send, later)).toEqual(["a@test.dev"]);
  });
});
