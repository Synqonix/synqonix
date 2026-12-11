/** The supplied palette, sampled from the brand image. Steps 100 to 900. */
export const STEPS = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const;

export const RAMPS = {
  n: { name: "Neutral", values: ["#f4f6fb", "#c3c8ce", "#9296a5", "#6f778a", "#545a6c", "#384055", "#293146", "#1b2335", "#111523"] },
  p: { name: "Primary", values: ["#f0e8fa", "#d1b7f4", "#b588f0", "#985ee9", "#7335d3", "#5d27af", "#431b89", "#2c0f5e", "#190331"] },
  s: { name: "Success", values: ["#e6fced", "#c1f8cf", "#97eaa7", "#7ee48d", "#6ad873", "#55b35b", "#3f8844", "#2a602c", "#123217"] },
  w: { name: "Warning", values: ["#f8eddc", "#f5dfbb", "#ecc685", "#e1af61", "#da9e47", "#ad7a32", "#855c22", "#5d3f14", "#312106"] },
  d: { name: "Danger", values: ["#f9e7e7", "#efb9b6", "#e5817d", "#dc605c", "#ce3e39", "#aa2c24", "#811f18", "#540f08", "#2f0506"] },
  i: { name: "Info", values: ["#e9effd", "#bcc9f6", "#85a1f1", "#5c81e7", "#375eda", "#1f43b0", "#183487", "#0b225e", "#021030"] },
} as const;

export type RampKey = keyof typeof RAMPS;

/** CSS variable declarations for every ramp step, e.g. `--p-500: #7335d3;`. */
export function rampCss(): string {
  return (Object.keys(RAMPS) as RampKey[]).flatMap((k) => RAMPS[k].values.map((v, i) => `--${k}-${STEPS[i]}:${v};`)).join("");
}

/** WCAG contrast ratio of two #rrggbb colours. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Resolves any CSS colour (including color-mix) to #rrggbb by painting it on a canvas. */
export function toHex(color: string): string {
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}
