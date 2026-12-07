import log from "../config/log.js";
import * as notes from "../services/notes.js";

/** @typedef {import("../types/index.ts").auth_req<import("../types/index.ts").note_body>} NewNoteRequest */
/** @typedef {import("../types/index.ts").note_view} NoteView */

/**
 * Picks the fields the client may see (no owner id, no __v).
 * @param {Pick<import("../types/index.ts").note_doc, "id" | "title" | "content" | "createdAt" | "updatedAt">} n
 * @returns {NoteView}
 */
const show = (n) => ({id: n.id, title: n.title, content: n.content, createdAt: n.createdAt, updatedAt: n.updatedAt});

/**
 * @param {NewNoteRequest} req
 * @param {import("express").Response<NoteView>} res
 * @returns {Promise<void>}
 */
export const new_note = async(req, res) => {
    const {title, content} = req.body ?? {};
    const note = await notes.add_note(req.user.id, /** @type {string} */ (title), /** @type {string} */ (content));
    log.info({userId: req.user.id, noteId: note.id}, "Note created");
    res.status(201).json(show(note));
};