import { createConfig } from "../../shared/eslint/base.js";

export default createConfig({
  ignores: ["js/*.min.js", "js/jquery*.js", "js/bootstrap*.js", "js/sweetalert2*.js", "js/confetti*.js"],
  globals: { confetti: "readonly" }
});
