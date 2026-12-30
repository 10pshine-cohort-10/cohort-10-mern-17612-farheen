import * as notes from "../data/note.ts";
import {HttpError} from "../utils/http_error.ts";

export const label_max = 30; // characters in one label
export const labels_max = 10; // labels on one note

/**
 * checks {labels: string[]} and returns the cleaned list (trimmed, no empties, no case-insensitive duplicates),
 * or an error message
 * @param {unknown} body
 * @returns {{labels: string[]} | {problem: string}}
 */
export const clean_labels = (body) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) return {problem: "Send labels"};
    const keys = Object.keys(body);
    if (keys.length !== 1 || keys[0] !== "labels") return {problem: "Only labels can be changed"};
    const list = /** @type {{labels: unknown}} */ (body).labels;
    if (!Array.isArray(list) || list.some((l) => typeof l !== "string")) return {problem: "labels must be a list of text"};
    /** @type {string[]} */
    const labels = [];
    for (const raw of /** @type {string[]} */ (list)) {
        const label = raw.trim();
        if (!label) return {problem: "A label cannot be empty"};
        if ([...label].length > label_max) return {problem: `A label can have at most ${label_max} characters`};
        if (!labels.some((l) => l.toLowerCase() === label.toLowerCase())) labels.push(label);
        if (labels.length > labels_max) return {problem: `A note can have at most ${labels_max} labels`}; // here, so a huge list stops early
    }
    return {labels};
};

const letters = /^[\p{L}\p{M} ]+$/u; // any language, no digits, symbols or tags

/**
 * refuses new labels with anything but letters and spaces; ones this person already has keep working
 * @param {string} user_id
 * @param {string[]} labels
 * @param {string[]} kept the person's own label list
 * @returns {Promise<void>}
 */
export const check_letters = async(user_id, labels, kept) => {
    const odd = labels.filter((l) => !letters.test(l) && !kept.includes(l));
    if (!odd.length) return;
    const used = (await notes.list_labels(user_id)).flatMap((n) => n.labels ?? []);
    if (odd.some((l) => !used.includes(l))) {
        throw new HttpError(400, "Use only letters and spaces in a label");
    }
};

/**
 * @param {string} user_id
 * @param {string} id
 * @param {unknown} body
 * @param {string[]} kept
 */
export const set_labels = async(user_id, id, body, kept) => {
    const checked = clean_labels(body);
    if ("problem" in checked) {
        throw new HttpError(400, checked.problem);
    }
    await check_letters(user_id, checked.labels, kept);
    const note = await notes.change_labels(user_id, id, checked.labels);
    if (!note) {
        throw new HttpError(404, "Note not found");
    }
    return note;
};

/**
 * @param {string} user_id
 */
export const all_labels = async(user_id) => notes.list_labels(user_id);
