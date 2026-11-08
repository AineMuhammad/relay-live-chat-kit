import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/session";
import { HttpError, parseBody, route } from "@/lib/http";
import { loginInput } from "@/lib/validation";
import { authenticate, toPublicAgent } from "@/server/agents";

export const POST = route(async (request: Request) => {
  const { email, password } = await parseBody(request, loginInput);
  const agent = await authenticate(getDb(), email, password);
  if (!agent) throw new HttpError(401, "Email or password is incorrect");
  (await cookies()).set(SESSION_COOKIE, await createSessionToken(agent.id), sessionCookieOptions);
  return NextResponse.json({ agent: toPublicAgent(agent) });
});
