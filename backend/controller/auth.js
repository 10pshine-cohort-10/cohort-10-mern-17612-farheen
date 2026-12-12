import log from "../config/log.js";
import * as auth from "../services/auth.js";

/** @typedef {import("../types/index.ts").signup_body} SignupBody */
/** @typedef {import("../types/index.ts").login_body} LoginBody */
/** @typedef {import("../types/index.ts").public_user} PublicUser */
/** @typedef {import("../types/index.ts").auth_req} AuthRequest */

/**
 * @param {import("express").Request<Record<string, string>, PublicUser, SignupBody | undefined>} req
 * @param {import("express").Response<PublicUser>} res
 * @param {import("express").NextFunction} next
 * @returns {Promise<void>}
 */
export const signup = async(req, res, next) => {
    try {
        const {name, email, password, confirmPassword} = /** @type {SignupBody} */ (req.body ?? {});
        const user = await auth.register(name, email, password, confirmPassword);
        log.info({userId: user.id}, "New user signed up");
        res.status(201).json({id: user.id, name: user.name, email: user.email});
    }
    catch (err) {
        next(err);
    }
};

/**
 * @param {import("express").Request<Record<string, string>, {token: string, user: PublicUser}, LoginBody | undefined>} req
 * @param {import("express").Response<{token: string, user: PublicUser}>} res
 * @param {import("express").NextFunction} next
 * @returns {Promise<void>}
 */
export const login = async(req, res, next) => {
    try {
        const {email, password} = /** @type {LoginBody} */ (req.body ?? {});
        const {token, user} = await auth.sign_in(email, password);
        log.info({userId: user.id}, "User logged in");
        res.json({token, user});
    }
    catch (err) {
        next(err);
    }
};

/**
 * @param {AuthRequest} req
 * @param {import("express").Response<{message: string}>} res
 * @param {import("express").NextFunction} next
 * @returns {Promise<void>}
 */
export const logout = async(req, res, next) => {
    try {
        await auth.sign_out(req.user.id);
        log.info({userId: req.user.id}, "User logged out");
        res.json({message: "Logged out"});
    }
    catch (err) {
        next(err);
    }
};

// check_token already loaded the user
/**
 * @param {AuthRequest} req
 * @param {import("express").Response<PublicUser>} res
 * @param {import("express").NextFunction} next
 * @returns {void}
 */
export const me = (req, res, next) => {
    try {
        const {user} = req;
        res.json({id: user.id, name: user.name, email: user.email});
    }
    catch (err) {
        next(err);
    }
};
