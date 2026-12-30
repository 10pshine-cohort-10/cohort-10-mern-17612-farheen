module.exports = {
    testTimeout: 20000, // whole screens are slow to test on a busy computer
    testMatch: ["<rootDir>/test/*.test.{ts,tsx}"],
    transform: {
        "\\.[jt]sx?$": ["@swc/jest", {jsc: {parser: {syntax: "typescript", tsx: true}, transform: {react: {runtime: "automatic"}}, target: "es2022"}}],
    },
    setupFiles: ["<rootDir>/test/setup.cjs"],
    moduleNameMapper: {"\\.(png|jpe?g|webp|svg|gif)$": "<rootDir>/test/image_stub.cjs"},
    transformIgnorePatterns: ["node_modules[\\\\/](?!\\.pnpm|chai)"], // chai is ESM only
    collectCoverageFrom: ["src/**/*.{ts,tsx}", "!src/main.tsx"],
    coverageReporters: ["text-summary", ["lcovonly", {projectRoot: ".."}]], // paths from the repo root, as SonarQube needs
};
