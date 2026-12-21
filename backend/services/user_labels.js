import * as users from "../data/user.ts";
import {check_letters, label_max} from "./labels.js";
import {HttpError} from "../utils/http_error.ts";

export const user_labels_max = 100; // labels one person can keep

/**
 * checks {labels: string[]} for the Labels page: trimmed, no empties, no case-insensitive duplicates
 * @param {unknown} body
 * @returns {{labels: string[]} | {problem: string}}
 */
export const clean_user_labels = (body) => {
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
        if (labels.length > user_labels_max) return {problem: `You can keep at most ${user_labels_max} labels`}; // here, so a huge list stops early
    }
    return {labels};
};

/**
 * @param {string} user_id
 * @param {unknown} body
 * @param {string[]} kept
 * @returns {Promise<string[]>}
 */
export const save_user_labels = async(user_id, body, kept) => {
    const checked = clean_user_labels(body);
    if ("problem" in checked) {
        throw new HttpError(400, checked.problem);
    }
    await check_letters(user_id, checked.labels, kept);
    const user = await users.set_labels(user_id, checked.labels);
    if (!user) {
        throw new HttpError(404, "User not found");
    }
    return [...(user.labels ?? [])];
};
