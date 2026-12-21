import log from "../config/log.js";
import * as archive from "../services/archive.js";

/** @typedef {import("../types/index.ts").auth_req<unknown>} ArchiveRequest */
/** @typedef {import("../types/index.ts").archive_view} archive_view */

/**
 * @param {{id: string, archived?: boolean | null}} n
 * @returns {archive_view}
 */
const show = (n) => ({id: n.id, archived: !!n.archived});

/**
 * PATCH /notes/:id/archive, archives or restores the signed in user's note
 * @param {ArchiveRequest} req
 * @param {import("express").Response<archive_view>} res
 * @returns {Promise<void>}
 */
export const set_archived = async(req, res) => {
    const note = await archive.set_archived(req.user.id, req.params.id, req.body);
    log.info({userId: req.user.id, noteId: note.id}, note.archived ? "Note archived" : "Note restored");
    res.json(show(note));
};

/**
 * GET /notes/archived, whether each note of the signed in user is archived
 * @param {ArchiveRequest} req
 * @param {import("express").Response<archive_view[]>} res
 * @returns {Promise<void>}
 */
export const list_archived = async(req, res) => {
    const list = await archive.all_archived(req.user.id);
    res.json(list.map(show));
};
