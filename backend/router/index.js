import express from "express";
import {signup, login, logout, me} from "../controller/auth.js";
import {check_token} from "../middleware/auth.js";
import {limit} from "../middleware/limit.js";
import {new_note, list_notes, get_note, update_note, remove_note} from "../controller/notes.js";
import {set_flags, list_flags} from "../controller/flags.js";
import {set_color, list_colors} from "../controller/colors.js";
import {set_archived, list_archived} from "../controller/archive.js";
import {set_labels, list_labels} from "../controller/labels.js";
import {set_title_style, list_title_styles} from "../controller/title_style.js";
import {import_notes} from "../controller/import_notes.js";
import {tell_changes} from "../realtime/socket.js";
import {get_user_labels, put_user_labels} from "../controller/user_labels.js";

/** @typedef {import("../types/index.ts").auth_req<import("../types/index.ts").note_body>} AuthRequest */
/** @typedef {import("express").Response} Response */
/** @typedef {import("express").NextFunction} NextFunction */
/** @typedef {(req: AuthRequest, res: Response, next: NextFunction) => void | Promise<void>} AuthenticatedHandler */
/** @type {import("express").Router} */
const router = express.Router();
const auth_limit = limit(10, 15 * 60 * 1000); // 10 tries per IP every 15 minutes
/** @typedef {import("express").RequestHandler} RequestHandler */

router.use(tell_changes);
router.post("/signup", auth_limit, signup);
router.post("/login", auth_limit, login);
router.post("/logout", check_token, /** @type {RequestHandler & AuthenticatedHandler} */ (logout));
router.get("/me", check_token, /** @type {RequestHandler & AuthenticatedHandler} */ (me));
router.get("/labels", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof get_user_labels} */ (get_user_labels));
router.put("/labels", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof put_user_labels} */ (put_user_labels));

router.post("/notes", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof new_note} */ (new_note));
router.post("/notes/import", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof import_notes} */ (import_notes));
router.get("/notes", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof list_notes} */ (list_notes));
router.get("/notes/flags", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof list_flags} */ (list_flags));
router.patch("/notes/:id/flags", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof set_flags} */ (set_flags));
router.get("/notes/colors", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof list_colors} */ (list_colors));
router.patch("/notes/:id/color", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof set_color} */ (set_color));
router.get("/notes/archived", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof list_archived} */ (list_archived));
router.patch("/notes/:id/archive", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof set_archived} */ (set_archived));
router.get("/notes/labels", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof list_labels} */ (list_labels));
router.patch("/notes/:id/labels", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof set_labels} */ (set_labels));
router.get("/notes/title-styles", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof list_title_styles} */ (list_title_styles));
router.patch("/notes/:id/title-style", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof set_title_style} */ (set_title_style));
router.get("/notes/:id", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof get_note} */ (get_note));
router.put("/notes/:id", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof update_note} */ (update_note));
router.delete("/notes/:id", check_token, /** @type {RequestHandler & AuthenticatedHandler & typeof remove_note} */ (remove_note));

export default router;
