import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
import eslintConfigPrettier from "eslint-config-prettier";

export default tseslint.config(
    {
        ignores: ["node_modules/**", "dist/**", "coverage/**", "apps/web/dist/**"],
    },

    {
        files: ["**/*.js", "**/*.mjs", "**/*.cjs"],
        ...js.configs.recommended,
        languageOptions: {
            globals: globals.node,
        },
    },

    {
        files: [
            "apps/api/**/*.ts",
            "apps/worker/**/*.ts",
            "packages/**/*.ts",
            "configs/**/*.ts",
            "shared/**/*.ts",
        ],
        extends: [js.configs.recommended, ...tseslint.configs.recommended],
        languageOptions: {
            globals: globals.node,
            parserOptions: {
                tsconfigRootDir: import.meta.dirname,
            },
        },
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

    eslintConfigPrettier,
);
