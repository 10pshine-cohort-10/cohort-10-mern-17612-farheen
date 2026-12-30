// real browsers have these; jsdom does not
const util = require("node:util");
globalThis.TextEncoder ??= util.TextEncoder;
globalThis.TextDecoder ??= util.TextDecoder;
