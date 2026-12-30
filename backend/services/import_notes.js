import * as notes from "../data/note.ts";
import {HttpError} from "../utils/http_error.ts";
import {note_colors} from "../models/note.ts";
import {body_problem, note_problem} from "./notes.js";
import {check_letters, clean_labels} from "./labels.js";

export const import_max = 1000; // notes in one file

/** @typedef {import("../types/index.ts").import_note} import_note */

/**
 * a date from the file, or now when it is missing, broken or in the future
 * @param {unknown} v
 * @returns {Date}
 */
const past_date = (v) => {
    const now = new Date();
    const d = typeof v === "string" ? new Date(v) : now;
    return d <= now ? d : now; // an invalid date is never <= now
};

/** @param {{title: string, content: string}} n */
const key = (n) => JSON.stringify([n.title, n.content]);

/**
 * checks one note from the file with the same rules as a note typed in the editor
 * @param {string} user_id
 * @param {unknown} raw
 * @param {string[]} kept
 * @returns {Promise<import_note>}
 */
const read_note = async(user_id, raw, kept) => {
    if (!raw || typeof raw !== "object") throw new HttpError(400, "Not a note");
    const n = /** @type {Record<string, any>} */ (raw);
    const bad = note_problem(n.title, n.content) || body_problem(n.content);
    if (bad) throw new HttpError(400, bad);
    const labels = clean_labels({labels: n.labels ?? []});
    if ("problem" in labels) throw new HttpError(400, labels.problem);
    await check_letters(user_id, labels.labels, kept);
    const createdAt = past_date(n.createdAt);
    const updatedAt = past_date(n.updatedAt ?? n.createdAt);
    return {
        title: (n.title ?? "").trim(), content: n.content, user: user_id, labels: labels.labels,
        important: n.important === true, archived: n.archived === true,
        color: note_colors.includes(n.color) ? n.color : "default",
        title_italic: n.title_italic !== false, title_underline: n.title_underline === true,
        createdAt, updatedAt: updatedAt < createdAt ? createdAt : updatedAt,
    };
};

/**
 * saves the good notes of an exported file; bad ones and ones already there are skipped with a reason
 * @param {string} user_id
 * @param {unknown} body
 * @param {string[]} kept the person's own label list
 * @returns {Promise<{imported: number, skipped: {note: number, reason: string}[]}>}
 */
export const import_notes = async(user_id, body, kept) => {
    const list = /** @type {{notes?: unknown} | undefined} */ (body)?.notes;
    if (!Array.isArray(list)) throw new HttpError(400, "This is not a Quick Notes export file");
    if (!list.length) throw new HttpError(400, "The file has no notes");
    if (list.length > import_max) throw new HttpError(400, `A file can have at most ${import_max} notes`);

    const have = new Set((await notes.list_notes(user_id)).map(key));
    /** @type {import_note[]} */
    const good = [];
    /** @type {{note: number, reason: string}[]} */
    const skipped = [];
    for (const [i, raw] of list.entries()) {
        try {
            const note = await read_note(user_id, raw, kept);
            if (have.has(key(note))) throw new HttpError(400, "Already in your notes");
            have.add(key(note));
            good.push(note);
        }
        catch (err) {
            if (!(err instanceof HttpError)) throw err;
            skipped.push({note: i + 1, reason: err.message});
        }
    }
    if (good.length) await notes.save_notes(good);
    return {imported: good.length, skipped};
};
