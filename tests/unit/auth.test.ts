import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSessionToken, readSessionToken } from "@/lib/auth/session";

describe("passwords", () => {
  it("hashes with a random salt and verifies", async () => {
    const a = await hashPassword("correct horse");
    const b = await hashPassword("correct horse");
    expect(a).not.toBe(b);
    expect(await verifyPassword("correct horse", a)).toBe(true);
    expect(await verifyPassword("wrong", a)).toBe(false);
    expect(await verifyPassword("x", "garbage")).toBe(false);
  });
});

describe("session tokens", () => {
  it("round-trips the agent id and rejects tampering", async () => {
    const token = await createSessionToken("agent-1");
    expect(await readSessionToken(token)).toBe("agent-1");
    expect(await readSessionToken(`${token}x`)).toBeNull();
    expect(await readSessionToken(undefined)).toBeNull();
  });
});
