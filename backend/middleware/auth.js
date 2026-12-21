import {read_user} from "../services/auth.js";
import {HttpError} from "../utils/http_error.ts";

/**
 * Checks the Bearer token and puts the signed in user on req.user.
 * @param {import("express").Request & {user?: import("../types/index.ts").user_doc}} req
 * @param {import("express").Response} res
 * @param {import("express").NextFunction} next
 * @returns {Promise<void>}
 */
export const check_token = async(req, res, next) => {
    const [scheme, token] = req.headers.authorization?.split(" ") ?? [];
    if (scheme !== "Bearer" || !token) {
        return next(new HttpError(401, "Please log in first"));
    }

    try {
        req.user = await read_user(token);
    }
    catch (err) {
        return next(err);
    }
    next();
};