import pino from "pino";

const log = pino({
    level: process.env.LOG_LEVEL || "info",
    redact: {paths: ["req.headers.authorization", "req.headers.cookie"], censor: "[hidden]"},
});

export default log;
