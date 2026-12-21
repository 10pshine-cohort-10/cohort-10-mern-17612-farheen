import log from "../config/log.js";
import * as importer from "../services/import_notes.js";

/**
 * POST /notes/import, adds the notes of an exported file to the signed in user
 * @param {import("../types/index.ts").auth_req<unknown>} req
 * @param {import("express").Response<{imported: number, skipped: {note: number, reason: string}[]}>} res
 * @returns {Promise<void>}
 */
export const import_notes = async(req, res) => {
    const result = await importer.import_notes(req.user.id, req.body, req.user.labels ?? []);
    log.info({userId: req.user.id, imported: result.imported, skipped: result.skipped.length}, "Notes imported");
    res.status(201).json(result);
};
