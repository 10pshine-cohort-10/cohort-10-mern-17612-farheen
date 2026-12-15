import log from "../config/log.js";
import * as colors from "../services/colors.js";

/** @typedef {import("../types/index.ts").auth_req<unknown>} ColorRequest */
/** @typedef {import("../types/index.ts").color_view} color_view */

/**
 * @param {{id: string, color?: string | null}} n
 * @returns {color_view}
 */
const show = (n) => ({id: n.id, color: n.color || "default"});

/**
 * PATCH /notes/:id/color, sets the card color of the signed in user's note
 * @param {ColorRequest} req
 * @param {import("express").Response<color_view>} res
 * @returns {Promise<void>}
 */
export const set_color = async(req, res) => {
    const note = await colors.set_color(req.user.id, req.params.id, req.body);
    log.info({userId: req.user.id, noteId: note.id}, "Note color updated");
    res.json(show(note));
};

/**
 * GET /notes/colors, the card color of every note of the signed in user
 * @param {ColorRequest} req
 * @param {import("express").Response<color_view[]>} res
 * @returns {Promise<void>}
 */
export const list_colors = async(req, res) => {
    const list = await colors.all_colors(req.user.id);
    res.json(list.map(show));
};
