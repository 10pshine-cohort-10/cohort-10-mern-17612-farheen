import * as notes from "../data/note.ts";
import {HttpError} from "../utils/http_error.ts";

const flag_keys = ["important", "pinned"];

/**
 * returns "" when the body only has important and/or pinned as true or false
 * @param {unknown} body
 * @returns {string}
 */
export const flags_problem = (body) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) return "Send important or pinned";
    const keys = Object.keys(body);
    if (!keys.length) return "Send important or pinned";
    if (keys.some((k) => !flag_keys.includes(k))) return "Only important and pinned can be changed";
    const values = /** @type {Record<string, unknown>} */ (body);
    if (keys.some((k) => typeof values[k] !== "boolean")) return "important and pinned must be true or false";
    return "";
};

/**
 * @param {string} user_id
 * @param {string} id
 * @param {unknown} body
 */
export const set_flags = async(user_id, id, body) => {
    const bad = flags_problem(body);
    if (bad) {
        throw new HttpError(400, bad);
    }
    const note = await notes.change_flags(user_id, id, /** @type {import("../types/index.ts").note_flags} */ (body));
    if (!note) {
        throw new HttpError(404, "Note not found");
    }
    return note;
};

/**
 * @param {string} user_id
 */
export const all_flags = async(user_id) => notes.list_flags(user_id);
