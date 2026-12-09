import { createConfig } from "../../shared/eslint/base.js";

export default createConfig({
  files: ["js/**/*.js", "tests/**/*.js", "scripts/**/*.mjs"],
  ignores: ["js/*.min.js"],
  globals: { particlesJS: "readonly" }
});
