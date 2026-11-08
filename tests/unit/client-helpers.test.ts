import { describe, expect, it } from "vitest";
import { describeUserAgent, formatRelative } from "@/lib/client/format";
import { filtersFromKey, inboxKey, upsertConversation } from "@/lib/client/inbox-cache";
import type { ConversationSummary } from "@/lib/client/types";

const conv = (id: string, lastMessageAt: string, extra: Partial<ConversationSummary> = {}) =>
  ({ id, status: "open", assignee: null, site: { id: "s1", name: "S", color: "#000000" }, lastMessageAt, ...extra }) as ConversationSummary;

describe("inbox cache", () => {
  it("round-trips filters through the SWR key", () => {
    const key = inboxKey({ status: "closed", assignee: "me", siteId: "s1" });
    expect(filtersFromKey(key)).toEqual({ status: "closed", assignee: "me", siteId: "s1", q: undefined });
    expect(filtersFromKey("/api/sites")).toBeNull();
  });

  it("moves an updated conversation to the top", () => {
    const list = [conv("a", "2026-01-02"), conv("b", "2026-01-01")];
    const result = upsertConversation(list, conv("b", "2026-01-03"), { status: "open", assignee: "all" }, "me");
    expect(result.map((c) => c.id)).toEqual(["b", "a"]);
  });

  it("removes a conversation that no longer matches the list's filters", () => {
    const list = [conv("a", "2026-01-02")];
    expect(upsertConversation(list, conv("a", "2026-01-02", { status: "closed" }), { status: "open", assignee: "all" }, "me")).toEqual([]);
    const assigned = conv("a", "2026-01-02", { assignee: { id: "other", name: "O" } });
    expect(upsertConversation(list, assigned, { status: "open", assignee: "unassigned" }, "me")).toEqual([]);
    expect(upsertConversation([], assigned, { status: "open", assignee: "me" }, "me")).toEqual([]);
  });
});

describe("formatting", () => {
  const now = new Date("2026-03-10T15:00:00");
  it("formats compact relative times", () => {
    expect(formatRelative("2026-03-10T14:59:40", now)).toBe("now");
    expect(formatRelative("2026-03-10T14:55:00", now)).toBe("5m");
    expect(formatRelative("2026-03-10T12:00:00", now)).toBe("3h");
    expect(formatRelative("2026-03-09T12:00:00", now)).toBe("Yesterday");
    expect(formatRelative("2026-01-04T12:00:00", now)).toBe("Jan 4");
  });

  it("describes common user agents", () => {
    expect(describeUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 Version/17.5 Safari/605.1.15")).toBe("Safari on macOS");
    expect(describeUserAgent("Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/130.0 Safari/537.36 Edg/130.0")).toBe("Edge on Windows");
    expect(describeUserAgent(null)).toBe("Unknown browser");
  });
});
