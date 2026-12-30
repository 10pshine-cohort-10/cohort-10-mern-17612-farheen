import * as notes from "../data/note.ts";
import {HttpError} from "../utils/http_error.ts";

/**
 * returns "" when the body is exactly {archived: true | false}
 * @param {unknown} body
 * @returns {string}
 */
export const archive_problem = (body) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) return "Send archived";
    const keys = Object.keys(body);
    if (keys.length !== 1 || keys[0] !== "archived") return "Only archived can be changed";
    if (typeof (/** @type {{archived: unknown}} */ (body)).archived !== "boolean") return "archived must be true or false";
    return "";
};

/**
 * @param {string} user_id
 * @param {string} id
 * @param {unknown} body
 */
export const set_archived = async(user_id, id, body) => {
    const bad = archive_problem(body);
    if (bad) {
        throw new HttpError(400, bad);
    }
    const note = await notes.change_archived(user_id, id, /** @type {{archived: boolean}} */ (body).archived);
    if (!note) {
        throw new HttpError(404, "Note not found");
    }
    return note;
};

/**
 * @param {string} user_id
 */
export const all_archived = async(user_id) => notes.list_archived(user_id);
