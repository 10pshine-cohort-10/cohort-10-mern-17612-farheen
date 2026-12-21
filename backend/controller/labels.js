import log from "../config/log.js";
import * as labels from "../services/labels.js";

/** @typedef {import("../types/index.ts").auth_req<unknown>} LabelsRequest */
/** @typedef {import("../types/index.ts").labels_view} labels_view */

/**
 * @param {{id: string, labels?: string[] | null}} n
 * @returns {labels_view}
 */
const show = (n) => ({id: n.id, labels: [...(n.labels ?? [])]});

/**
 * PATCH /notes/:id/labels, replaces the labels of the signed in user's note
 * @param {LabelsRequest} req
 * @param {import("express").Response<labels_view>} res
 * @returns {Promise<void>}
 */
export const set_labels = async(req, res) => {
    const note = await labels.set_labels(req.user.id, req.params.id, req.body, req.user.labels ?? []);
    log.info({userId: req.user.id, noteId: note.id}, "Note labels updated");
    res.json(show(note));
};

/**
 * GET /notes/labels, the labels of every note of the signed in user
 * @param {LabelsRequest} req
 * @param {import("express").Response<labels_view[]>} res
 * @returns {Promise<void>}
 */
export const list_labels = async(req, res) => {
    const list = await labels.all_labels(req.user.id);
    res.json(list.map(show));
};
