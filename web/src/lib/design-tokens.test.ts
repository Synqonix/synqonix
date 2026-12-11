import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Reads the token blocks of globals.css and resolves `var(--x)` chains to hex, so contrast is checked on what ships. */
const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const end = css.indexOf("\n}", start);
  const out: Record<string, string> = {};
  for (const m of css.slice(start, end).matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

const root = block(":root");
const dark = { ...root, ...block(".dark") };

function resolve(tokens: Record<string, string>, name: string, depth = 0): string {
  const value = tokens[name];
  if (value === undefined) throw new Error(`token --${name} is not defined`);
  const ref = /^var\(--([a-z0-9-]+)\)$/.exec(value);
  if (ref) {
    if (depth > 8) throw new Error(`token --${name} loops`);
    return resolve(tokens, ref[1], depth + 1);
  }
  if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`token --${name} is "${value}": use a #rrggbb hex or var(--token) so contrast can be checked`);
  return value.toLowerCase();
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// [foreground, background, minimum ratio]: 4.5 for text, 3 for control borders, focus rings and icons.
const PAIRS: [string, string, number][] = [
  ["foreground", "background", 4.5], ["muted-foreground", "background", 4.5], ["text-subtle", "background", 4.5], ["foreground", "surface", 4.5],
  ["muted-foreground", "surface-sunken", 4.5], ["muted-foreground", "muted", 4.5], ["muted-foreground", "surface", 4.5], ["primary-text", "background", 4.5], ["primary-text", "surface", 4.5],
  ["primary-foreground", "primary", 4.5], ["primary-foreground", "primary-hover", 4.5], ["primary-text", "accent-soft", 4.5], ["foreground", "selected", 4.5], ["link", "background", 4.5], ["link", "surface", 4.5], ["link", "link-soft", 4.5], ["primary-text", "selected", 4.5], ["primary-text", "accent-soft", 4.5],
  ["secondary-foreground", "secondary", 4.5], ["rail-foreground", "rail", 4.5],
  ["success-text", "success-soft", 4.5], ["warning-text", "warning-soft", 4.5], ["danger-text", "danger-soft", 4.5], ["info-text", "info-soft", 4.5],
  ["success-on", "success", 4.5], ["warning-on", "warning", 4.5], ["danger-on", "danger", 4.5], ["info-on", "info", 4.5],
  ["success-text", "background", 4.5], ["danger-text", "background", 4.5],
  ["control-border", "surface", 3], ["focus", "background", 3], ["focus", "surface", 3],
];

describe.each([["light", root], ["dark", dark]] as const)("design tokens (%s)", (_name, tokens) => {
  it.each(PAIRS)("%s on %s is at least %d:1", (fg, bg, min) => {
    expect(ratio(resolve(tokens, fg), resolve(tokens, bg))).toBeGreaterThanOrEqual(min);
  });

  it("defines the whole palette: six colours, nine steps", () => {
    for (const c of ["n", "p", "s", "w", "d", "i"]) for (const s of [100, 200, 300, 400, 500, 600, 700, 800, 900]) expect(resolve(tokens, `${c}-${s}`)).toMatch(/^#[0-9a-f]{6}$/);
  });
});
