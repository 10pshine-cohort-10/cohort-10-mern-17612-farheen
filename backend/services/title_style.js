import * as notes from "../data/note.ts";
import {HttpError} from "../utils/http_error.ts";

const style_keys = ["italic", "underline"];

/**
 * returns "" when the body only has italic and/or underline as true or false
 * @param {unknown} body
 * @returns {string}
 */
export const title_style_problem = (body) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) return "Send italic or underline";
    const keys = Object.keys(body);
    if (!keys.length) return "Send italic or underline";
    if (keys.some((k) => !style_keys.includes(k))) return "Only italic and underline can be changed";
    const values = /** @type {Record<string, unknown>} */ (body);
    if (keys.some((k) => typeof values[k] !== "boolean")) return "italic and underline must be true or false";
    return "";
};

/**
 * @param {string} user_id
 * @param {string} id
 * @param {unknown} body
 */
export const set_title_style = async(user_id, id, body) => {
    const bad = title_style_problem(body);
    if (bad) {
        throw new HttpError(400, bad);
    }
    const {italic, underline} = /** @type {{italic?: boolean, underline?: boolean}} */ (body);
    /** @type {{title_italic?: boolean, title_underline?: boolean}} */
    const change = {};
    if (italic !== undefined) change.title_italic = italic;
    if (underline !== undefined) change.title_underline = underline;
    const note = await notes.change_title_style(user_id, id, change);
    if (!note) {
        throw new HttpError(404, "Note not found");
    }
    return note;
};

/**
 * @param {string} user_id
 */
export const all_title_styles = async(user_id) => notes.list_title_styles(user_id);
