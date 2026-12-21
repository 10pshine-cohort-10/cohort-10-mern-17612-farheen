process.env.TSX_TSCONFIG_PATH = "tsconfig.app.json";

module.exports = {
    "node-option": ["import=tsx"],
    spec: ["test/*.test.ts"],
};
