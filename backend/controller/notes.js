import log from "../config/log.js";
import * as notes from "../services/notes.js";

/** @typedef {import("../types/index.ts").auth_req<import("../types/index.ts").note_body>} note_dataRequest */
/** @typedef {import("../types/index.ts").note_view} note_view */

/**
 * Picks the fields the client may see (no owner id, no __v).
 * @param {Pick<import("../types/index.ts").note_doc, "id" | "title" | "content" | "createdAt" | "updatedAt">} n
 * @returns {note_view}
 */
const show = (n) => ({id: n.id, title: n.title, content: n.content, createdAt: n.createdAt, updatedAt: n.updatedAt});

/**
 * @param {note_dataRequest} req
 * @param {import("express").Response<note_view>} res
 * @returns {Promise<void>}
 */
export const new_note = async(req, res) => {
    const {title, content} = req.body ?? {};
    const note = await notes.add_note(req.user.id, /** @type {string} */ (title), /** @type {string} */ (content));
    log.info({userId: req.user.id, noteId: note.id}, "Note created");
    res.status(201).json(show(note));
};
/**
 * @param {import("../types/index.ts").auth_req<import("../types/index.ts").note_body>} req
 * @param {import("express").Response<import("../types/index.ts").note_view[]>} res
 * @returns {Promise<void>}
 */
export const list_notes = async(req, res) => {
    const list = await notes.all_notes(req.user.id);
    res.json(list.map(show));
};

/**
 * @param {import("../types/index.ts").auth_req<import("../types/index.ts").note_body>} req
 * @param {import("express").Response<import("../types/index.ts").note_view>} res
 * @returns {Promise<void>}
 */
export const get_note = async(req, res) => {
    res.json(show(await notes.one_note(req.user.id, req.params.id)));
};

/**
 * @param {note_dataRequest} req
 * @param {import("express").Response<note_view>} res
 * @returns {Promise<void>}
 */
export const update_note = async(req, res) => {
    const {title, content} = /** @type {{title?: string, content?: string}} */ (req.body ?? {});
    const note = await notes.edit_note(req.user.id, req.params.id, title, content);
    log.info({userId: req.user.id, noteId: note.id}, "Note updated");
    res.json(show(note));
};

/**
 * @param {note_dataRequest} req
 * @param {import("express").Response<{message: string}>} res
 * @returns {Promise<void>}
 */
export const remove_note = async(req, res) => {
    const note = await notes.delete_note(req.user.id, req.params.id);
    log.info({userId: req.user.id, noteId: note.id}, "Note deleted");
    res.json({message: "Note deleted"});
};
