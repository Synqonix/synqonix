import { describe, expect, it } from "vitest";
import { readableOn } from "@/lib/color";

describe("readableOn", () => {
  it("uses white on dark and dark on light colours", () => {
    expect(readableOn("#2563eb")).toBe("#ffffff");
    expect(readableOn("#facc15")).toBe("#111523");
  });
  it("falls back for non-hex values", () => {
    expect(readableOn("var(--info)")).toBe("var(--foreground)");
  });
});
