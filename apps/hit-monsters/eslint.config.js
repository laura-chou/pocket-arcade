export default [
  {
    files: ["js/**/*.js", "tests/**/*.js"],
    ignores: ["js/*.min.js", "js/jquery*.js", "js/bootstrap*.js", "js/sweetalert2*.js", "js/confetti*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        window: "readonly",
        document: "readonly",
        sessionStorage: "readonly",
        location: "readonly",
        Audio: "readonly",
        fetch: "readonly",
        URL: "readonly",
        setTimeout: "readonly",
        clearTimeout: "readonly",
        setInterval: "readonly",
        clearInterval: "readonly",
        console: "readonly",
        $: "readonly",
        Swal: "readonly",
        confetti: "readonly",
        process: "readonly"
      }
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": "warn"
    }
  }
];
