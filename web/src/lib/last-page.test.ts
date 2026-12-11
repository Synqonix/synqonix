// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { isResumable, readLastPage, saveLastPage } from "./last-page";

describe("last page", () => {
  beforeEach(() => localStorage.clear());

  it("only workspace pages can be resumed", () => {
    expect(isResumable("/w/abc")).toBe(true);
    expect(isResumable("/w/abc/projects/p1?view=board")).toBe(true);
    expect(isResumable("/dashboard")).toBe(false);
    expect(isResumable("/settings/security")).toBe(false);
    expect(isResumable("https://evil.example/w/abc")).toBe(false);
  });

  it("is kept per user", () => {
    saveLastPage("u1", "/w/a/chat");
    expect(readLastPage("u1")).toBe("/w/a/chat");
    expect(readLastPage("u2")).toBeNull();
  });

  it("ignores pages that cannot be resumed", () => {
    saveLastPage("u1", "/dashboard");
    expect(readLastPage("u1")).toBeNull();
  });
});
