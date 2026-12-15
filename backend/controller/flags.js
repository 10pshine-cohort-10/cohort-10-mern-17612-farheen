import log from "../config/log.js";
import * as flags from "../services/flags.js";

/** @typedef {import("../types/index.ts").auth_req<unknown>} FlagsRequest */
/** @typedef {import("../types/index.ts").flags_view} flags_view */

/**
 * @param {{id: string, important?: boolean | null, pinned?: boolean | null}} n
 * @returns {flags_view}
 */
const show = (n) => ({id: n.id, important: !!n.important, pinned: !!n.pinned});

/**
 * PATCH /notes/:id/flags, sets important and/or pinned on the signed in user's note
 * @param {FlagsRequest} req
 * @param {import("express").Response<flags_view>} res
 * @returns {Promise<void>}
 */
export const set_flags = async(req, res) => {
    const note = await flags.set_flags(req.user.id, req.params.id, req.body);
    log.info({userId: req.user.id, noteId: note.id}, "Note flags updated");
    res.json(show(note));
};

/**
 * GET /notes/flags, important and pinned of every note of the signed in user
 * @param {FlagsRequest} req
 * @param {import("express").Response<flags_view[]>} res
 * @returns {Promise<void>}
 */
export const list_flags = async(req, res) => {
    const list = await flags.all_flags(req.user.id);
    res.json(list.map(show));
};
