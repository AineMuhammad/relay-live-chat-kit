import { and, eq } from "drizzle-orm";
import type { Database } from "@/db/client";
import { conversations, visitors, type Visitor } from "@/db/schema";
import { randomToken, sha256 } from "./tokens";
import { visitorDisplayName } from "./visitor-names";

interface VisitorMeta {
  pageUrl?: string;
  userAgent?: string | null;
}

export async function createVisitor(db: Database, siteId: string, meta: VisitorMeta) {
  const token = randomToken();
  const [visitor] = await db
    .insert(visitors)
    .values({
      siteId,
      tokenHash: sha256(token),
      displayName: visitorDisplayName(token),
      lastPageUrl: meta.pageUrl ?? null,
      userAgent: meta.userAgent?.slice(0, 400) ?? null,
    })
    .returning();
  return { visitor, token };
}

export async function findVisitor(db: Database, siteId: string, token: string): Promise<Visitor | null> {
  const [visitor] = await db
    .select()
    .from(visitors)
    .where(and(eq(visitors.siteId, siteId), eq(visitors.tokenHash, sha256(token))))
    .limit(1);
  return visitor ?? null;
}

export async function touchVisitor(db: Database, visitorId: string, meta: VisitorMeta) {
  await db
    .update(visitors)
    .set({ lastSeenAt: new Date(), ...(meta.pageUrl && { lastPageUrl: meta.pageUrl }) })
    .where(eq(visitors.id, visitorId));
}

export async function findConversationForVisitor(db: Database, visitorId: string) {
  const [conversation] = await db.select().from(conversations).where(eq(conversations.visitorId, visitorId)).limit(1);
  return conversation ?? null;
}

/** One thread per visitor; concurrent first messages race safely on the unique visitor_id. */
export async function getOrCreateConversation(db: Database, visitor: Visitor) {
  const [created] = await db
    .insert(conversations)
    .values({ siteId: visitor.siteId, visitorId: visitor.id })
    .onConflictDoNothing({ target: conversations.visitorId })
    .returning();
  if (created) return { conversation: created, created: true };
  const existing = await findConversationForVisitor(db, visitor.id);
  return { conversation: existing!, created: false };
}
