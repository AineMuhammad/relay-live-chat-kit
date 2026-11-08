import { describe, expect, it } from "vitest";
import { cannedReplyInput, conversationUpdateInput, MAX_MESSAGE_LENGTH, siteInput, widgetMessageInput } from "@/lib/validation";

describe("siteInput", () => {
  it("normalises and deduplicates allowed origins", () => {
    const parsed = siteInput.parse({ name: " Shop ", allowedOrigins: ["https://Shop.com/", "https://shop.com", " ", "https://*.shop.com"] });
    expect(parsed.name).toBe("Shop");
    expect(parsed.allowedOrigins).toEqual(["https://shop.com", "https://*.shop.com"]);
    expect(parsed.color).toBe("#1F5E4B");
  });

  it("reports which origin is invalid", () => {
    const result = siteInput.safeParse({ name: "Shop", allowedOrigins: ["shop.com"] });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain('"shop.com"');
  });

  it("rejects colors that are not 6-digit hex (they end up in CSS)", () => {
    expect(siteInput.safeParse({ name: "S", allowedOrigins: [], color: "red;}" }).success).toBe(false);
  });
});

describe("message input", () => {
  it("trims and bounds the body", () => {
    expect(widgetMessageInput.parse({ body: "  hi  ", clientId: "abcdefgh" }).body).toBe("hi");
    expect(widgetMessageInput.safeParse({ body: "   ", clientId: "abcdefgh" }).success).toBe(false);
    expect(widgetMessageInput.safeParse({ body: "x".repeat(MAX_MESSAGE_LENGTH + 1), clientId: "abcdefgh" }).success).toBe(false);
  });

  it("only accepts http(s) page URLs", () => {
    const base = { body: "hi", clientId: "abcdefgh" };
    expect(widgetMessageInput.safeParse({ ...base, pageUrl: "https://shop.example.com/cart" }).success).toBe(true);
    expect(widgetMessageInput.safeParse({ ...base, pageUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(widgetMessageInput.safeParse({ ...base, pageUrl: "data:text/html,hi" }).success).toBe(false);
  });

  it("only accepts safe client ids", () => {
    expect(widgetMessageInput.safeParse({ body: "hi", clientId: "<script>" }).success).toBe(false);
  });
});

describe("other inputs", () => {
  it("lowercases canned reply shortcuts and forbids spaces", () => {
    expect(cannedReplyInput.parse({ shortcut: "Refund", title: "t", body: "b" }).shortcut).toBe("refund");
    expect(cannedReplyInput.safeParse({ shortcut: "two words", title: "t", body: "b" }).success).toBe(false);
  });

  it("requires at least one change when updating a conversation", () => {
    expect(conversationUpdateInput.safeParse({}).success).toBe(false);
    expect(conversationUpdateInput.safeParse({ assigneeId: null }).success).toBe(true);
  });
});
