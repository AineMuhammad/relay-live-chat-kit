import { describe, expect, it } from "vitest";
import { cannedQuery, expandCannedReply } from "@/shared/canned";

const vars = { visitorName: "Amber", agentName: "Maya", siteName: "Juniper" };

describe("expandCannedReply", () => {
  it("replaces known placeholders, tolerating spaces and case", () => {
    expect(expandCannedReply("Hi {{visitor_name}}, I'm {{ Agent_Name }} from {{site_name}}.", vars)).toBe("Hi Amber, I'm Maya from Juniper.");
  });

  it("leaves unknown placeholders untouched", () => {
    expect(expandCannedReply("Order {{order_id}}", vars)).toBe("Order {{order_id}}");
  });
});

describe("cannedQuery", () => {
  it("opens the picker only when the composer holds a single /shortcut", () => {
    expect(cannedQuery("/")).toBe("");
    expect(cannedQuery("/Ref")).toBe("ref");
    expect(cannedQuery("hello /ref")).toBeNull();
    expect(cannedQuery("/ref more")).toBeNull();
  });
});
