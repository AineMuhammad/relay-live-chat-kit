import { asc, eq } from "drizzle-orm";
import type { z } from "zod";
import type { Database } from "@/db/client";
import { sites, type Site } from "@/db/schema";
import { notFound } from "@/lib/http";
import type { siteInput, siteUpdateInput } from "@/lib/validation";
import type { WidgetConfig } from "@/shared/types";
import { generateSiteKey } from "./tokens";

export async function findSiteByKey(db: Database, publicKey: string): Promise<Site | null> {
  const [site] = await db.select().from(sites).where(eq(sites.publicKey, publicKey)).limit(1);
  return site ?? null;
}

export const listSites = (db: Database) => db.select().from(sites).orderBy(asc(sites.createdAt));

export async function createSite(db: Database, input: z.infer<typeof siteInput>) {
  const [site] = await db.insert(sites).values({ ...input, publicKey: generateSiteKey() }).returning();
  return site;
}

export async function updateSite(db: Database, id: string, input: z.infer<typeof siteUpdateInput>) {
  const [site] = await db.update(sites).set(input).where(eq(sites.id, id)).returning();
  if (!site) throw notFound("Site not found");
  return site;
}

export async function rotateSiteKey(db: Database, id: string) {
  const [site] = await db.update(sites).set({ publicKey: generateSiteKey() }).where(eq(sites.id, id)).returning();
  if (!site) throw notFound("Site not found");
  return site;
}

export async function deleteSite(db: Database, id: string) {
  const deleted = await db.delete(sites).where(eq(sites.id, id)).returning({ id: sites.id });
  if (deleted.length === 0) throw notFound("Site not found");
}

export function toWidgetConfig(site: Site): WidgetConfig {
  return { siteName: site.name, color: site.color, position: site.position, greeting: site.greeting };
}
