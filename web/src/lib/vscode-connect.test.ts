import { describe, expect, it } from "vitest";
import { callbackUrl, codeCallbackUrl, editorName, parseChallenge, parseState, schemeFrom } from "./vscode-connect";

describe("vscode connect", () => {
  it("accepts only hex state values", () => {
    expect(parseState("a".repeat(32))).toBe("a".repeat(32));
    for (const bad of [null, "", "short", "zz".repeat(16), "a".repeat(32) + "&x=1", "a".repeat(65)]) expect(parseState(bad)).toBeNull();
  });

  it("builds a callback to the extension's own address only", () => {
    expect(callbackUrl("sqx_abc", "ab".repeat(16))).toBe(`vscode://synqonix.synqonix/auth?token=sqx_abc&state=${"ab".repeat(16)}`);
    expect(callbackUrl("sqx_abc", "ab".repeat(16), "vscode-insiders")).toMatch(/^vscode-insiders:\/\/synqonix\.synqonix\/auth\?/);
  });

  it("falls back to stable VS Code for any other scheme", () => {
    expect(schemeFrom("javascript")).toBe("vscode");
    expect(schemeFrom("https")).toBe("vscode");
    expect(schemeFrom("vscode-insiders")).toBe("vscode-insiders");
  });

  it("accepts the editors based on VS Code, and nothing else", () => {
    for (const ok of ["vscode", "vscode-insiders", "cursor", "windsurf", "vscodium"]) expect(schemeFrom(ok)).toBe(ok);
    for (const bad of ["file", "http", "VSCODE", "cursor:", "vscode://x", "", null, undefined]) expect(schemeFrom(bad)).toBe("vscode");
    expect(editorName("cursor")).toBe("Cursor");
  });

  it("accepts only a sha256 hex challenge", () => {
    expect(parseChallenge("ab".repeat(32))).toBe("ab".repeat(32));
    for (const bad of [null, "", "ab".repeat(31), "AB".repeat(32), "zz".repeat(32), "ab".repeat(33)]) expect(parseChallenge(bad)).toBeNull();
  });

  it("builds a code link that carries no token", () => {
    const url = codeCallbackUrl("co de", "ab".repeat(16), "cursor");
    expect(url).toBe(`cursor://synqonix.synqonix/auth?code=co%20de&state=${"ab".repeat(16)}`);
    expect(url).not.toContain("token=");
  });
});
