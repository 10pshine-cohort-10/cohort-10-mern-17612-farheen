import log from "../config/log.js";
import {HttpError} from "../utils/http_error.ts";
/** @typedef {{count: number, reset: number}} Hit */

// shortcut: memory per process, use express-rate-limit with a shared store when running more than one server
/**
 * @param {number} max
 * @param {number} window_ms
 * @returns {import("express").RequestHandler}
 */
export const limit = (max, window_ms) => {
    /** @type {Map<string, Hit>} */
    const hits = new Map();
    setInterval(() => {
        const now = Date.now();
        for (const [ip, hit] of hits) if (hit.reset <= now) hits.delete(ip);
    }, window_ms).unref();

    /** @type {import("express").RequestHandler} */
    const handler = (req, res, next) => {
        const now = Date.now();
        const key = req.ip ?? "unknown";
        let hit = hits.get(key);
        if (!hit || hit.reset <= now) {
            hit = {count: 0, reset: now + window_ms};
            hits.set(key, hit);
        }
        hit.count++;

        if (hit.count > max) {
            log.warn({path: req.path}, "Too many tries");
            res.set("Retry-After", String(Math.ceil((hit.reset - now) / 1000)));
            return next(new HttpError(429, "Too many tries, please wait and try again"));
        }
        next();
    };
    return handler;
};