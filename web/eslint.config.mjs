import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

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
  // The screens are generated from the old design files (scripts/convert-view.mjs) and carry their
  // logic over verbatim, so they are not held to the typed-code rules yet.
  {
    files: ["components/views/**"],
    rules: { "@typescript-eslint/ban-ts-comment": "off" },
  },
  // The layout links the design's own stylesheets and fonts on purpose (one per page, no bundler).
  {
    files: ["app/layout.tsx"],
    rules: { "@next/next/no-page-custom-font": "off", "@next/next/no-css-tags": "off" },
  },
]);

export default eslintConfig;
