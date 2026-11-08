import { describe, expect, it } from "vitest";
import { formatSse, sseResponse } from "@/lib/realtime/sse";

describe("formatSse", () => {
  it("serialises id, event and JSON data", () => {
    expect(formatSse({ id: 7, event: "message", data: { a: 1 } })).toBe('id: 7\nevent: message\ndata: {"a":1}\n\n');
  });

  it("splits multi-line strings into several data lines", () => {
    expect(formatSse({ data: "a\nb" })).toBe("data: a\ndata: b\n\n");
  });
});

describe("sseResponse", () => {
  it("streams frames, then runs cleanup when the client disconnects", async () => {
    const client = new AbortController();
    let cleaned = false;
    const res = sseResponse(new Request("http://x", { signal: client.signal }), (channel) => {
      channel.send({ event: "hello", data: { ok: true } });
      return () => {
        cleaned = true;
      };
    });
    expect(res.headers.get("content-type")).toContain("text/event-stream");

    const reader = res.body!.getReader();
    let text = "";
    while (!text.includes("event: hello")) text += new TextDecoder().decode((await reader.read()).value);
    expect(text).toContain("retry: 2000");
    expect(text).toContain('data: {"ok":true}');

    client.abort();
    await reader.read().catch(() => undefined);
    expect(cleaned).toBe(true);
  });
});
