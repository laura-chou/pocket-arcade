// The three games run the same browser code, so they share one ESLint setup.
// Each app adds only the globals its own pages rely on.
export const browserGlobals = {
  window: "readonly",
  document: "readonly",
  sessionStorage: "readonly",
  localStorage: "readonly",
  location: "readonly",
  history: "readonly",
  navigator: "readonly",
  Audio: "readonly",
  Image: "readonly",
  fetch: "readonly",
  URL: "readonly",
  URLSearchParams: "readonly",
  setTimeout: "readonly",
  clearTimeout: "readonly",
  setInterval: "readonly",
  clearInterval: "readonly",
  console: "readonly",
  process: "readonly",
  $: "readonly",
  Swal: "readonly"
};

export const createConfig = ({ files, ignores = [], globals = {} } = {}) => [
  {
    files: files ?? ["js/**/*.js", "tests/**/*.js"],
    ignores,
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...browserGlobals, ...globals }
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": "warn"
    }
  }
];
