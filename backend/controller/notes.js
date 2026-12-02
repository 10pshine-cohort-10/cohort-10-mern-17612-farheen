import log from "../config/log.js";
import * as notes from "../services/notes.js";

/** @typedef {import("express").Response} Response */
/** @typedef {import("../types/index.ts").AuthRequest<import("../types/index.ts").NoteBody>} NewNoteRequest */
/** @typedef {import("../types/index.ts").NoteView} NoteView */

/**
 * Picks the fields the client may see (no owner id, no __v).
 * @param {Pick<import("../types/index.ts").NoteDoc, "id" | "title" | "content" | "createdAt" | "updatedAt">} n
 * @returns {NoteView}
 */
const show = (n) => ({id: n.id, title: n.title, content: n.content, createdAt: n.createdAt, updatedAt: n.updatedAt});

/**
 * @param {NewNoteRequest} req
 * @param {Response<NoteView>} res
 * @returns {Promise<void>}
 */
export const new_note = async(req, res) => {
    const {title, content} = req.body ?? {};
    const note = await notes.add_note(req.user.id, title, content);
    log.info({userId: req.user.id, noteId: note.id}, "Note created");
    res.status(201).json(show(note));
};
export const remove_note = async(req, res) => {
    const note = await notes.delete_note(req.user.id, req.params.id);
    log.info({userId: req.user.id, noteId: note.id}, "Note deleted");
    res.json({message: "Note deleted"});
};