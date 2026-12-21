import * as notes from "../data/note.ts";
import {HttpError} from "../utils/http_error.ts";

// code that could run in a page. The screen already shows it as plain text; this keeps it from being saved at all
const code_tags = /^<[\s/]*(script|iframe|object|embed|svg|img|link|style|meta)\b/i;
const code_attrs = /\son\w+\s*=|javascript:/i;
/** @param {string} s */
const has_script = (s) => (s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").match(/<[^<>]*/g) ?? []).some((tag) => code_tags.test(tag) || code_attrs.test(tag));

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
    // numbers, symbols or emojis alone are not a title; it needs a letter (any language)
    if (t && !/\p{L}/u.test(t)) return "Title needs some text, not only numbers, symbols or emojis";
    if ([...(content ?? "")].length > 20000) return "Note is too long (20000 characters max)";
    if (has_script(t) || has_script(content ?? "")) return "Scripts are not allowed in a note";
    return "";
};

/**
 * a note needs real text in its body; tags alone (an empty line from the editor) do not count
 * @param {string | undefined} content
 * @returns {string}
 */
export const body_problem = (content) => {
    const text = (content ?? "").replace(/<[^<>]*>/g, "").replace(/&nbsp;|\u200B/g, " ").trim();
    if (!text) return "Write something in the note body";
    // codes like &amp; are symbols, not letters
    return /[\p{L}\p{N}]/u.test(text.replace(/&\w+;/g, "")) ? "" : "Write some words in the note body, not only symbols or emojis";
};

/**
 * @param {string} user_id
 * @param {string} title
 * @param {string} content
 * @returns {ReturnType<typeof notes.save_note>}
 */
export const add_note = async(user_id, title, content) => {
    const bad = note_problem(title, content) || body_problem(content);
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
    // the body may be left out of an edit (only the title changes), but it cannot be emptied
    const bad = note_problem(title, content) || (content !== undefined ? body_problem(content) : "");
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
