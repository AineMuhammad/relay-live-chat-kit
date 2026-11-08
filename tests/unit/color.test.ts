import { describe, expect, it } from "vitest";
import { contrastRatio, isHexColor, readableTextColor } from "@/shared/color";

describe("color helpers", () => {
  it("validates 6-digit hex colors only", () => {
    expect(isHexColor("#1F5E4B")).toBe(true);
    expect(isHexColor("#fff")).toBe(false);
    expect(isHexColor("red")).toBe(false);
    expect(isHexColor("#1F5E4B; background:url(x)")).toBe(false);
  });

  it("computes WCAG contrast ratios", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 0);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBe(1);
  });

  it("picks white text on dark brands and dark text on light brands", () => {
    expect(readableTextColor("#1F5E4B")).toBe("#FFFFFF");
    expect(readableTextColor("#F5D76E")).toBe("#14201B");
  });
});
