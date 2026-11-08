import { describe, expect, it } from "vitest";
import { newMessageEmail } from "@/lib/email";
import { generateSiteKey } from "@/server/tokens";
import { visitorDisplayName } from "@/server/visitor-names";

describe("visitor names", () => {
  it("are stable for a seed and look like 'Adjective Animal'", () => {
    expect(visitorDisplayName("abc")).toBe(visitorDisplayName("abc"));
    expect(visitorDisplayName("abc")).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/);
  });
});

describe("site keys", () => {
  it("are prefixed and unique", () => {
    const keys = new Set(Array.from({ length: 50 }, generateSiteKey));
    expect(keys.size).toBe(50);
    expect([...keys][0]).toMatch(/^lc_[0-9a-f]{24}$/);
  });
});

describe("new message email", () => {
  it("escapes visitor content in the HTML version", () => {
    const email = newMessageEmail({ agentName: "Maya", visitorName: "Amber Fox", siteName: "Shop", preview: "<img src=x onerror=alert(1)>", url: "https://app/inbox?c=1" });
    expect(email.html).not.toContain("<img");
    expect(email.html).toContain("&lt;img");
    expect(email.subject).toBe("New message from Amber Fox on Shop");
    expect(email.text).toContain("https://app/inbox?c=1");
  });
});
