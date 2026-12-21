import log from "../config/log.js";
import * as user_labels from "../services/user_labels.js";

/** @typedef {import("../types/index.ts").auth_req<unknown>} LabelsRequest */

/**
 * GET /labels, the labels this person keeps on the Labels page
 * @param {LabelsRequest} req
 * @param {import("express").Response<{labels: string[]}>} res
 * @returns {void}
 */
export const get_user_labels = (req, res) => {
    res.json({labels: [...(req.user.labels ?? [])]});
};

/**
 * PUT /labels, replaces this person's label list
 * @param {LabelsRequest} req
 * @param {import("express").Response<{labels: string[]}>} res
 * @returns {Promise<void>}
 */
export const put_user_labels = async(req, res) => {
    const labels = await user_labels.save_user_labels(req.user.id, req.body, req.user.labels ?? []);
    log.info({userId: req.user.id, count: labels.length}, "User labels updated");
    res.json({labels});
};
