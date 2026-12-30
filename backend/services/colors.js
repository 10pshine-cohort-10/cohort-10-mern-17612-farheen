import * as notes from "../data/note.ts";
import {note_colors} from "../models/note.ts";
import {HttpError} from "../utils/http_error.ts";

/**
 * returns "" when the body is exactly {color: <one of the listed names>}
 * @param {unknown} body
 * @returns {string}
 */
export const color_problem = (body) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) return "Send a color";
    const keys = Object.keys(body);
    if (keys.length !== 1 || keys[0] !== "color") return "Only color can be changed";
    const {color} = /** @type {{color: unknown}} */ (body);
    if (typeof color !== "string" || !note_colors.includes(/** @type {typeof note_colors[number]} */ (color))) {
        return `Color must be one of: ${note_colors.join(", ")}`;
    }
    return "";
};

/**
 * @param {string} user_id
 * @param {string} id
 * @param {unknown} body
 */
export const set_color = async(user_id, id, body) => {
    const bad = color_problem(body);
    if (bad) {
        throw new HttpError(400, bad);
    }
    const note = await notes.change_color(user_id, id, /** @type {{color: string}} */ (body).color);
    if (!note) {
        throw new HttpError(404, "Note not found");
    }
    return note;
};

/**
 * @param {string} user_id
 */
export const all_colors = async(user_id) => notes.list_colors(user_id);
