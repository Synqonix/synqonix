/**
 * The editor's sign-in handshake: `/connect/vscode?state=…&challenge=…` → one-time code →
 * `<scheme>://synqonix.synqonix/auth?code=…&state=…`. Older extensions send no challenge and get the
 * token itself in the link (`callbackUrl`).
 */

const EXTENSION_AUTHORITY = "synqonix.synqonix";

/** Editors based on VS Code register their own link scheme; only these may receive a sign-in. */
export const EDITOR_SCHEMES = ["vscode", "vscode-insiders", "cursor", "windsurf", "vscodium"] as const;
export type EditorScheme = (typeof EDITOR_SCHEMES)[number];

const EDITOR_NAMES: Record<EditorScheme, string> = {
  vscode: "VS Code",
  "vscode-insiders": "VS Code Insiders",
  cursor: "Cursor",
  windsurf: "Windsurf",
  vscodium: "VSCodium",
};

/** The state the extension generated; anything that is not a plain hex string is rejected. */
export function parseState(raw: string | null | undefined): string | null {
  return raw && /^[a-f0-9]{16,64}$/.test(raw) ? raw : null;
}

/** sha256 of the extension's secret, as 64 hex characters. */
export function parseChallenge(raw: string | null | undefined): string | null {
  return raw && /^[a-f0-9]{64}$/.test(raw) ? raw : null;
}

/** Any scheme that is not an approved editor falls back to stable VS Code. */
export function schemeFrom(raw: string | null | undefined): EditorScheme {
  return (EDITOR_SCHEMES as readonly string[]).includes(raw ?? "") ? (raw as EditorScheme) : "vscode";
}

export const editorName = (scheme: EditorScheme) => EDITOR_NAMES[scheme];

/** Link back to the editor carrying a one-time code (new flow). */
export function codeCallbackUrl(code: string, state: string, scheme: EditorScheme = "vscode"): string {
  return `${scheme}://${EXTENSION_AUTHORITY}/auth?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`;
}

/** Link back to the editor carrying the token itself (old extensions that send no challenge). */
export function callbackUrl(token: string, state: string, scheme: EditorScheme = "vscode"): string {
  return `${scheme}://${EXTENSION_AUTHORITY}/auth?token=${encodeURIComponent(token)}&state=${encodeURIComponent(state)}`;
}
