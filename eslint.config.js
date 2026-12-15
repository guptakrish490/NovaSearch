import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
import eslintConfigPrettier from "eslint-config-prettier";

export default tseslint.config(
    {
        ignores: ["node_modules/**", "dist/**", "coverage/**"],
    },

    // JavaScript recommended rules
    {
        files: ["**/*.js", "**/*.mjs", "**/*.cjs"],
        ...js.configs.recommended,
        languageOptions: {
            globals: globals.node,
        },
    },

    // TypeScript recommended rules
    ...tseslint.configs.recommended,

    // Node.js environment for TypeScript files
    {
        files: ["src/**/*.ts"],
        languageOptions: {
            globals: globals.node,
        },
    },

    {
        rules: {
            "@typescript-eslint/no-unused-vars": [
                "error",
                {
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_",
                    caughtErrorsIgnorePattern: "^_",
                },
            ],
        },
    },

    // Disable ESLint rules that conflict with Prettier
    eslintConfigPrettier,
);
