import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Local, untracked tool output (test runs, review ledgers).
    ".scratch/**",
    // Unused three.js experiment; nothing imports it, so it never reaches a bundle.
    "src/components/Glass.jsx",
  ]),
]);
