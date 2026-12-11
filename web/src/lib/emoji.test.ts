import { describe, expect, it } from "vitest";
import { EMOJI, EMOJI_GROUPS, searchEmoji } from "@/lib/emoji";

describe("emoji data", () => {
  it("every entry has a character and search words", () => {
    for (const x of EMOJI) { expect(x.e.length).toBeGreaterThan(0); expect(x.k.length).toBeGreaterThan(0); }
  });
  it("has the expected groups", () => {
    expect(EMOJI_GROUPS).toEqual(["Smileys", "People", "Nature", "Food", "Activities", "Objects", "Symbols"]);
  });
  it("search finds by word and ranks word starts first", () => {
    expect(searchEmoji("rocket")[0].e).toBe("🚀");
    expect(searchEmoji("thumb")[0].e).toBe("👍");
    expect(searchEmoji("")).toHaveLength(EMOJI.length);
    expect(searchEmoji("zzzzzz")).toEqual([]);
    const heart = searchEmoji("heart");
    expect(heart.length).toBeGreaterThan(3);
  });
});
