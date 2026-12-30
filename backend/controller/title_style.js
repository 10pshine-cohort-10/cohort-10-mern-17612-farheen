import log from "../config/log.js";
import * as title_style from "../services/title_style.js";

/** @typedef {import("../types/index.ts").auth_req<unknown>} TitleStyleRequest */
/** @typedef {import("../types/index.ts").title_style_view} title_style_view */

/**
 * notes saved before this field existed have none: italic is the default look, underline is off
 * @param {{id: string, title_italic?: boolean | null, title_underline?: boolean | null}} n
 * @returns {title_style_view}
 */
const show = (n) => ({id: n.id, italic: n.title_italic ?? true, underline: !!n.title_underline});

/**
 * PATCH /notes/:id/title-style, sets italic and/or underline on the title of the signed in user's note
 * @param {TitleStyleRequest} req
 * @param {import("express").Response<title_style_view>} res
 * @returns {Promise<void>}
 */
export const set_title_style = async(req, res) => {
    const note = await title_style.set_title_style(req.user.id, req.params.id, req.body);
    log.info({userId: req.user.id, noteId: note.id}, "Note title style updated");
    res.json(show(note));
};

/**
 * GET /notes/title-styles, the title style of every note of the signed in user
 * @param {TitleStyleRequest} req
 * @param {import("express").Response<title_style_view[]>} res
 * @returns {Promise<void>}
 */
export const list_title_styles = async(req, res) => {
    const list = await title_style.all_title_styles(req.user.id);
    res.json(list.map(show));
};
