import { createConfig } from "./shared/eslint/base.js";

// Each app lints itself with the same base; this config covers the shared
// modules and the landing page tests, and keeps vendored code out.
export default [
  { ignores: ["apps/**", "services/**", "node_modules/**", "shared/vendor/**", "public/**"] },
  ...createConfig({
    files: ["shared/**/*.js", "*.test.mjs"],
    globals: { globalThis: "readonly" }
  })
];
