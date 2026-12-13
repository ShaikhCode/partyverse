import js from "@eslint/js";
import globals from "globals";
export default [
  {
    files: ["**/*.{jsx,js,mjs}"],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.serviceworker,
      },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      ...js.configs.recommended.rules,
      "no-control-regex": "off",
      "no-unused-vars": [
        "error",
        { varsIgnorePattern: "^[A-Z]", args: "none" },
      ],
    },
  },
];
