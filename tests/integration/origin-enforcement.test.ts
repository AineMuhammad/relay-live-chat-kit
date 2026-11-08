import { describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { visitors } from "@/db/schema";
import { POST as postMessage } from "@/app/api/widget/messages/route";
import { OPTIONS as preflight, POST as postSession } from "@/app/api/widget/session/route";
import { GET as stream } from "@/app/api/widget/stream/route";
import { createConversation, createSite } from "./helpers";

const BASE = "http://app.test";

function widgetRequest(path: string, key: string, init: { origin?: string; method?: string; body?: unknown; headers?: Record<string, string> } = {}) {
  const headers: Record<string, string> = { "content-type": "application/json", ...init.headers };
  if (init.origin) headers.origin = init.origin;
  return new Request(`${BASE}${path}?key=${key}`, {
    method: init.method ?? "POST",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
}

describe("allowed origin enforcement", () => {
  it("serves the widget config to an allowed origin with CORS headers", async () => {
    const site = await createSite({ allowedOrigins: ["https://shop.example.com"] });
    const res = await postSession(widgetRequest("/api/widget/session", site.publicKey, { origin: "https://shop.example.com", body: {} }));
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("https://shop.example.com");
    expect((await res.json()).config.siteName).toBe(site.name);
  });

  it.each([
    ["a different domain", "https://evil.example"],
    ["the right host over http", "http://shop.example.com"],
    ["a different port", "https://shop.example.com:8443"],
    ["a lookalike suffix", "https://shop.example.com.evil.io"],
    ["an opaque origin", "null"],
  ])("rejects %s with 403 and no CORS headers", async (_label, origin) => {
    const site = await createSite({ allowedOrigins: ["https://shop.example.com"] });
    const res = await postSession(widgetRequest("/api/widget/session", site.publicKey, { origin, body: {} }));
    expect(res.status).toBe(403);
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("rejects requests that carry no origin at all", async () => {
    const site = await createSite();
    const res = await postSession(widgetRequest("/api/widget/session", site.publicKey, { body: {} }));
    expect(res.status).toBe(403);
  });

  it("returns 404 for an unknown site key", async () => {
    const res = await postSession(widgetRequest("/api/widget/session", "lc_does_not_exist", { origin: "https://shop.example.com", body: {} }));
    expect(res.status).toBe(404);
  });

  it("matches wildcard subdomains but not the apex domain", async () => {
    const site = await createSite({ allowedOrigins: ["https://*.example.org"] });
    const ok = await postSession(widgetRequest("/api/widget/session", site.publicKey, { origin: "https://blog.example.org", body: {} }));
    const apex = await postSession(widgetRequest("/api/widget/session", site.publicKey, { origin: "https://example.org", body: {} }));
    expect(ok.status).toBe(200);
    expect(apex.status).toBe(403);
  });

  it("enforces origins per site: one site's origin cannot use another site's key", async () => {
    await createSite({ allowedOrigins: ["https://a.example"] });
    const siteB = await createSite({ allowedOrigins: ["https://b.example"] });
    const res = await postSession(widgetRequest("/api/widget/session", siteB.publicKey, { origin: "https://a.example", body: {} }));
    expect(res.status).toBe(403);
  });

  it("answers CORS preflight only for allowed origins", async () => {
    const site = await createSite({ allowedOrigins: ["https://shop.example.com"] });
    const allowed = await preflight(widgetRequest("/api/widget/session", site.publicKey, { origin: "https://shop.example.com", method: "OPTIONS" }));
    const denied = await preflight(widgetRequest("/api/widget/session", site.publicKey, { origin: "https://evil.example", method: "OPTIONS" }));
    expect(allowed.status).toBe(204);
    expect(allowed.headers.get("access-control-allow-methods")).toContain("POST");
    expect(denied.status).toBe(403);
  });

  it("does not create visitors or messages for a disallowed origin", async () => {
    const site = await createSite({ allowedOrigins: ["https://shop.example.com"] });
    const res = await postMessage(
      widgetRequest("/api/widget/messages", site.publicKey, { origin: "https://evil.example", body: { body: "spam", clientId: "client-abcdef" } }),
    );
    expect(res.status).toBe(403);
    expect(await getDb().select().from(visitors)).toHaveLength(0);
  });

  it("refuses the realtime stream from a disallowed origin even with a valid visitor token", async () => {
    const site = await createSite({ allowedOrigins: ["https://shop.example.com"] });
    const { token } = await createConversation(site.id);
    const res = await stream(
      new Request(`${BASE}/api/widget/stream?key=${site.publicKey}&token=${token}`, { headers: { origin: "https://evil.example" } }),
    );
    expect(res.status).toBe(403);
  });

  it("does not accept a visitor token from another site", async () => {
    const siteA = await createSite({ allowedOrigins: ["https://shop.example.com"] });
    const siteB = await createSite({ allowedOrigins: ["https://shop.example.com"] });
    const { token } = await createConversation(siteA.id);
    const res = await postSession(widgetRequest("/api/widget/session", siteB.publicKey, { origin: "https://shop.example.com", body: { token } }));
    expect((await res.json()).visitor).toBeNull();
  });

  it("recovers the origin of same-origin requests from Sec-Fetch-Site", async () => {
    const site = await createSite({ allowedOrigins: [BASE] });
    const res = await postSession(
      widgetRequest("/api/widget/session", site.publicKey, { body: {}, headers: { "sec-fetch-site": "same-origin" } }),
    );
    expect(res.status).toBe(200);
  });
});
