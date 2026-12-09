export default [
  {
    files: ["js/**/*.js", "tests/**/*.js", "scripts/**/*.mjs"],
    ignores: ["js/*.min.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        window: "readonly",
        document: "readonly",
        sessionStorage: "readonly",
        Audio: "readonly",
        console: "readonly",
        $: "readonly",
        Swal: "readonly",
        particlesJS: "readonly",
        process: "readonly",
      }
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": "warn"
    }
  }
];
