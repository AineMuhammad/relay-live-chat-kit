import { jwtVerify, SignJWT } from "jose";
import { serverEnv } from "@/lib/env";

export const SESSION_COOKIE = "lc_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

const key = () => new TextEncoder().encode(serverEnv().AUTH_SECRET);

export async function createSessionToken(agentId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(agentId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key());
}

export async function readSessionToken(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_TTL_SECONDS,
};
