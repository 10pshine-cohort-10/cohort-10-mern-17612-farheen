import * as notes from "../data/note.ts";
import {HttpError} from "../utils/http_error.ts";

/**
 * @param {string | undefined} title
 * @param {string | undefined} content
 * @returns {string}
 */
export const note_problem = (title, content) => {
    if (title !== undefined && typeof title !== "string") return "Title must be text";
    if (content !== undefined && typeof content !== "string") return "Content must be text";
    const t = (title ?? "").trim();
    if (!t && !(content ?? "").trim()) return "Write a title or some text first";
    if ([...t].length > 200) return "Title is too long (200 characters max)";
    if ([...(content ?? "")].length > 20000) return "Note is too long (20000 characters max)";
    return "";
};

/**
 * @param {string} user_id
 * @param {string} title
 * @param {string} content
 * @returns {ReturnType<typeof notes.save_note>}
 */
export const add_note = async(user_id, title, content) => {
    const bad = note_problem(title, content);
    if (bad) {
        throw new HttpError(400, bad);
    }
    return notes.save_note({title: (title ?? "").trim(), content: content ?? "", user: user_id});
};
/**
 * @param {string} user_id
 * @returns {ReturnType<typeof notes.list_notes>}
 */
export const all_notes = async(user_id) => notes.list_notes(user_id);

/**
 * @param {string} user_id
 * @param {string} id
 */

export const one_note = async(user_id, id) => {
    const note = await notes.find_note(user_id, id);
    if (!note) {
        throw new HttpError(404, "Note not found");
    }
    return note;
};

/**
 * @param {string} user_id
 * @param {string} id
 * @param {string | undefined} title
 * @param {string | undefined} content
 */
export const edit_note = async(user_id, id, title, content) => {
    if (title === undefined && content === undefined) {
        throw new HttpError(400, "Send a title or some text to change");
    }
    const bad = note_problem(title, content);
    if (bad) {
        throw new HttpError(400, bad);
    }
    /** @type {{title?: string, content?: string}} */
    const change = {};
    if (title !== undefined) change.title = title.trim();
    if (content !== undefined) change.content = content;
    const note = await notes.change_note(user_id, id, change);
    if (!note) {
        throw new HttpError(404, "Note not found");
    }
    return note;
};

/**
 * @param {string} user_id
 * @param {string} id
 */
export const delete_note = async(user_id, id) => {
    const note = await notes.drop_note(user_id, id);
    if (!note) {
        throw new HttpError(404, "Note not found");
    }
    return note;
};
