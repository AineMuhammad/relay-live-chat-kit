import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import type { Database } from "@/db/client";
import { agents, conversations, type Agent } from "@/db/schema";
import { newMessageEmail, type SendEmail } from "@/lib/email";
import { serverEnv } from "@/lib/env";
import { getConversationSummary } from "./conversations";

/** An agent counts as online while their dashboard stream has pinged within this window. */
export const ONLINE_WINDOW_MS = 60_000;
/** At most one email per conversation in this window, so a chatty visitor does not flood inboxes. */
export const NOTIFY_COOLDOWN_MS = 10 * 60_000;

type Recipient = Pick<Agent, "id" | "email" | "name" | "emailNotifications" | "lastSeenAt">;

export function isOnline(lastSeenAt: Date | null, now: Date): boolean {
  return lastSeenAt !== null && now.getTime() - lastSeenAt.getTime() < ONLINE_WINDOW_MS;
}

/**
 * The assignee is notified if they are offline. An unassigned conversation is announced to every
 * offline agent — unless somebody is online to pick it up.
 */
export function pickRecipients<T extends Recipient>(team: T[], assigneeId: string | null, now: Date): T[] {
  if (assigneeId) {
    const assignee = team.find((a) => a.id === assigneeId);
    return assignee && assignee.emailNotifications && !isOnline(assignee.lastSeenAt, now) ? [assignee] : [];
  }
  if (team.some((a) => isOnline(a.lastSeenAt, now))) return [];
  return team.filter((a) => a.emailNotifications);
}

export async function notifyOfflineAgents(
  db: Database,
  conversationId: string,
  send: SendEmail,
  now = new Date(),
): Promise<string[]> {
  const summary = await getConversationSummary(db, conversationId);
  if (!summary) return [];

  const team = await db.select().from(agents);
  const recipients = pickRecipients(team, summary.assignee?.id ?? null, now);
  if (recipients.length === 0) return [];

  // Claim the cooldown atomically so parallel messages send a single email.
  const claimed = await db
    .update(conversations)
    .set({ lastNotifiedAt: now })
    .where(
      and(
        eq(conversations.id, conversationId),
        or(
          isNull(conversations.lastNotifiedAt),
          lt(conversations.lastNotifiedAt, sql`${new Date(now.getTime() - NOTIFY_COOLDOWN_MS).toISOString()}::timestamptz`),
        ),
      ),
    )
    .returning({ id: conversations.id });
  if (claimed.length === 0) return [];

  const url = `${serverEnv().APP_URL}/inbox?c=${conversationId}`;
  const results = await Promise.allSettled(
    recipients.map((agent) =>
      send({
        to: agent.email,
        ...newMessageEmail({
          agentName: agent.name,
          visitorName: summary.visitor.name,
          siteName: summary.site.name,
          preview: summary.lastMessagePreview,
          url,
        }),
      }),
    ),
  );
  results.forEach((r) => r.status === "rejected" && console.error("[email] failed", r.reason));
  return recipients.map((a) => a.email);
}

export async function recordAgentPresence(db: Database, agentId: string) {
  await db.update(agents).set({ lastSeenAt: new Date() }).where(eq(agents.id, agentId));
}
