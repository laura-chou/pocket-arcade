export default [
  {
    files: ["js/**/*.js", "tests/**/*.js"],
    ignores: ["js/*.min.js", "js/jquery*.js", "js/bootstrap*.js", "js/sweetalert2*.js", "js/css-doodle*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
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
        URLSearchParams: "readonly",
        setTimeout: "readonly",
        clearTimeout: "readonly",
        setInterval: "readonly",
        clearInterval: "readonly",
        console: "readonly",
        $: "readonly",
        Swal: "readonly",
        bootstrap: "readonly",
        Textillate: "readonly",
        process: "readonly"
      }
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": "warn"
    }
  }
];
