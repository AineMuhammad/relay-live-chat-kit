import { asc, eq } from "drizzle-orm";
import type { z } from "zod";
import type { Database } from "@/db/client";
import { cannedReplies } from "@/db/schema";
import { badRequest, notFound } from "@/lib/http";
import type { cannedReplyInput, cannedReplyUpdateInput } from "@/lib/validation";
import { isUniqueViolation } from "./db-errors";

export const listCannedReplies = (db: Database) => db.select().from(cannedReplies).orderBy(asc(cannedReplies.shortcut));

export async function createCannedReply(db: Database, input: z.infer<typeof cannedReplyInput>) {
  try {
    const [reply] = await db.insert(cannedReplies).values(input).returning();
    return reply;
  } catch (error) {
    if (isUniqueViolation(error)) throw badRequest("Shortcut already in use", { shortcut: "Shortcut already in use" });
    throw error;
  }
}

export async function updateCannedReply(db: Database, id: string, input: z.infer<typeof cannedReplyUpdateInput>) {
  try {
    const [reply] = await db
      .update(cannedReplies)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(cannedReplies.id, id))
      .returning();
    if (!reply) throw notFound("Canned reply not found");
    return reply;
  } catch (error) {
    if (isUniqueViolation(error)) throw badRequest("Shortcut already in use", { shortcut: "Shortcut already in use" });
    throw error;
  }
}

export async function deleteCannedReply(db: Database, id: string) {
  const deleted = await db.delete(cannedReplies).where(eq(cannedReplies.id, id)).returning({ id: cannedReplies.id });
  if (deleted.length === 0) throw notFound("Canned reply not found");
}
