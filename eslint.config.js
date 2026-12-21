// the SonarQube JavaScript/TypeScript rules, run locally: pnpm lint
import sonarjs from "eslint-plugin-sonarjs";
import tseslint from "typescript-eslint";

export default tseslint.config(
    {ignores: ["**/node_modules/", "**/dist/", "**/coverage/"]},
    {
        files: ["backend/**/*.{js,ts}", "frontend/src/**/*.{ts,tsx}"],
        ignores: ["backend/test/**"],
        extends: [sonarjs.configs.recommended],
        rules: {
            // short ternary chains are this project's style
            "sonarjs/no-nested-conditional": "off",
            "sonarjs/no-nested-template-literals": "off",
        },
        languageOptions: {parser: tseslint.parser, parserOptions: {ecmaFeatures: {jsx: true}}},
    },
    // known debt: Dashboard holds all the page state; reported, but does not fail the check
    {
        files: ["frontend/src/component/Dashboard.tsx"],
        rules: {"sonarjs/cognitive-complexity": "warn", "sonarjs/no-nested-functions": "warn"},
    },
);
