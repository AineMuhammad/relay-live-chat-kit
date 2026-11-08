import { describe, expect, it } from "vitest";
import { isOriginAllowed, normalizeOrigin, normalizeOriginPattern } from "@/shared/origins";

describe("normalizeOriginPattern", () => {
  it.each([
    ["https://Shop.Example.com", "https://shop.example.com"],
    ["https://shop.example.com/", "https://shop.example.com"],
    ["http://localhost:3000", "http://localhost:3000"],
    ["https://example.com:443", "https://example.com"],
    ["https://*.Example.com", "https://*.example.com"],
    ["https://*.example.com:8443", "https://*.example.com:8443"],
  ])("normalizes %s", (input, expected) => {
    expect(normalizeOriginPattern(input)).toBe(expected);
  });

  it.each(["example.com", "ftp://example.com", "https://example.com/path", "https://*example.com", "https://a.*.example.com", "*", "https://user@example.com", ""])(
    "rejects %s",
    (input) => {
      expect(normalizeOriginPattern(input)).toBeNull();
    },
  );
});

describe("isOriginAllowed", () => {
  const patterns = ["https://shop.example.com", "http://localhost:3000", "https://*.docs.example.org"];

  it.each(["https://shop.example.com", "HTTPS://SHOP.EXAMPLE.COM", "http://localhost:3000", "https://v2.docs.example.org", "https://a.b.docs.example.org"])(
    "allows %s",
    (origin) => expect(isOriginAllowed(origin, patterns)).toBe(true),
  );

  it.each([
    ["missing", null],
    ["opaque", "null"],
    ["other host", "https://evil.example"],
    ["scheme downgrade", "http://shop.example.com"],
    ["other port", "http://localhost:3001"],
    ["suffix attack", "https://shop.example.com.evil.io"],
    ["prefix attack", "https://evilshop.example.com"],
    ["wildcard apex", "https://docs.example.org"],
    ["wildcard lookalike", "https://evil-docs.example.org"],
    ["garbage", "not a url"],
  ])("rejects %s", (_label, origin) => expect(isOriginAllowed(origin, patterns)).toBe(false));

  it("rejects everything when no origins are configured", () => {
    expect(isOriginAllowed("https://shop.example.com", [])).toBe(false);
  });
});

describe("normalizeOrigin", () => {
  it("strips paths and default ports", () => {
    expect(normalizeOrigin("https://example.com:443/a?b")).toBe("https://example.com");
  });
});
