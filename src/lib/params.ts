import { z } from "zod";
import { notFound } from "./http";

const uuid = z.string().uuid();

/** Resolves a dynamic `[id]` segment, treating malformed ids as not found. */
export async function idParam(ctx: { params: Promise<{ id: string }> }): Promise<string> {
  const { id } = await ctx.params;
  if (!uuid.safeParse(id).success) throw notFound();
  return id;
}
