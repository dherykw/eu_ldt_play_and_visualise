import js from "@eslint/js";
import tseslint from "typescript-eslint";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import prettier from "eslint-config-prettier";
import prettierPlugin from "eslint-plugin-prettier";
import airbnb from "eslint-config-airbnb";
import airbnbTypeScript from "eslint-config-airbnb-typescript";

export default [
  {
    files: ["src/**/*.{js,mjs,cjs,ts,jsx,tsx}"],
  },
  {
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
    },
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  react.configs.flat.recommended,
  {
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
      prettier: prettierPlugin,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "prettier/prettier": "error", // Prettier como regla de ESLint
    },
  },
  {
    name: "airbnb",
    rules: airbnb.rules,
  },
  {
    name: "airbnb-typescript",
    rules: airbnbTypeScript.rules,
  },
  prettier, // Desactiva reglas de ESLint que chocan con Prettier
  {
    settings: {
      react: {
        version: "detect",
      },
    },
    rules: {
      "react/react-in-jsx-scope": "off", // No necesario en React 17+
    },
  },
];
