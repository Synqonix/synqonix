import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Design system: class names use the semantic tokens in globals.css, never raw palette colours or one-off sizes.
const RAW_COLOUR = "\\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|shadow|accent|caret|decoration)-(?:red|green|blue|amber|yellow|orange|gray|grey|slate|zinc|neutral|stone|emerald|rose|sky|indigo|violet|purple|pink|teal|cyan|lime|fuchsia|white|black)(?:-\\d+)?\\b";
const ONE_OFF = "\\b(?:text|leading|tracking|rounded|shadow)-\\[";
const designRule = (re, message) => ({ selector: `:matches(Literal, TemplateElement)[value.raw=/${re}/], Literal[value=/${re}/]`, message });

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/app/design/**", "src/**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": ["error",
        designRule(RAW_COLOUR, "Use a semantic colour token (bg-surface, text-danger-text, ...) instead of a raw palette colour."),
        designRule(ONE_OFF, "Use a size from the scale (text-small, text-micro, text-sm, ...) instead of an arbitrary value."),
      ],
    },
  },
]);

export default eslintConfig;
