import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import * as users from "../data/user.ts";
import log from "../config/log.js";
import {HttpError} from "../utils/http_error.ts";

/**
 * @param {unknown} e
 * @returns {string}
 */
const normal_email = (e) => (typeof e === "string" ? e.trim().toLowerCase() : "");
const name_re = /^.{2,20}$/u;
const name_chars = /^[\p{L}\p{M}' .-]+$/u; // same as check_name in the frontend
const email_max = 150;
/** @param {unknown} email */
const check_email_length = (email) => {
    if (normal_email(email).length > email_max) throw new HttpError(400, `Email is too long (${email_max} characters max)`);
};
const email_re = /^(?=.{6,150}$)[a-z0-9][a-z0-9._%+'-]*@[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/i;
// strong password: every rule must pass. \p{..} classes so letters and digits from any language count.
/** @type {[(p: string) => boolean, string][]} */
const pass_rules = [
    [(p) => [...p].length >= 8, "at least 8 characters"], // [...p] counts an emoji as 1, not 2
    [(p) => /\p{Lu}/u.test(p), "an uppercase letter"],
    [(p) => /\p{Ll}/u.test(p), "a lowercase letter"],
    [(p) => /\p{Nd}/u.test(p), "a number"],
    [(p) => /[^\p{L}\p{N}\s]/u.test(p), "a special character (like ! @ # $ %)"],
];

/**
 * returns "" for a strong password, otherwise a message that names every missing rule
 * @param {unknown} p
 * @returns {string}
 */
export const password_problem = (p) => {
    if (typeof p !== "string") return "Password is required";
    // bcrypt ignores everything after 72 bytes, and letters like Urdu or emoji take 2-4 bytes each
    if (Buffer.byteLength(p) > 72) return "Password is too long (72 bytes max)";
    const missing = pass_rules.filter(([ok]) => !ok(p)).map(([, rule]) => rule);
    if (!missing.length) return "";
    const list = missing.length > 1 ? `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}` : missing[0];
    return `Password needs ${list}`;
};

/**
 * called once at startup: a missing, example or short key would let anyone forge tokens
 * @param {string | undefined} [s]
 * @returns {void}
 */
export const check_secret = (s = process.env.JWT_SECRET) => {
    if (!s || s.startsWith("change_me") || s.length < 32) {
        throw new Error("JWT_SECRET must be set to at least 32 random characters (not the example value)");
    }
};

/**
 * @param {{id: string, ver: number}} user
 * @returns {string}
 */
export const make_token = (user) => jwt.sign({id: user.id, ver: user.ver}, /** @type {string} */ (process.env.JWT_SECRET), {expiresIn: "1h"});

/**
 * @param {string} token
 * @returns {{id: string, ver: number, exp: number}}
 */
export const read_token = (token) => /** @type {{id: string, ver: number, exp: number}} */ (jwt.verify(token, /** @type {string} */ (process.env.JWT_SECRET), {algorithms: ["HS256"]}));

// token must be valid and still current: the user exists and has not logged out since it was made
/**
 * @param {string} token
 * @returns {Promise<import("../types/index.ts").user_doc>}
 */
export const read_user = async(token) => {
    /** @type {{id: string, ver: number}} */
    let data;
    try {
        data = read_token(token);
    }
    catch {
        log.warn("Bad token");
        throw new HttpError(401, "Session is not valid, log in again");
    }
    const user = await users.find_by_id(data.id);
    if (!user || user.ver !== data.ver) {
        log.warn("Old or unknown token");
        throw new HttpError(401, "Session is not valid, log in again");
    }
    return user;
};

// ends every session of this user: tokens made before this no longer match user.ver
/**
 * @param {string} id
 */
export const sign_out = async(id) => users.bump_ver(id);

/**
 * @param {unknown} name
 * @param {unknown} email
 * @param {unknown} password
 * @param {unknown} confirm
 */
export const register = async(name, email, password, confirm) => {
    if (typeof name !== "string" || !name_re.test(name.trim())) {
        throw new HttpError(400, "Name needs 2 to 20 characters");
    }
    if (!name_chars.test(name.trim())) {
        throw new HttpError(400, "Name can only have letters, spaces and ' . -");
    }
    if (!/\p{L}/u.test(name)) {
        throw new HttpError(400, "Name needs letters");
    }
    check_email_length(email);
    if (!email_re.test(normal_email(email))) {
        throw new HttpError(400, "Email is not valid");
    }
    const weak = password_problem(password);
    if (weak) {
        throw new HttpError(400, weak);
    }
    // the retyped password must match, so a typo cannot lock the user out of a new account
    if (confirm !== password) {
        throw new HttpError(400, "Passwords do not match");
    }

    const taken = await users.find_by_email(normal_email(email));
    if (taken) {
        log.warn("Signup failed, email taken");
        throw new HttpError(409, "This email is already used");
    }

    const hash = await bcrypt.hash(/** @type {string} */ (password), 10);
    return users.save_user({name: name.trim(), email: normal_email(email), password: hash});
};

/**
 * @param {unknown} email
 * @param {unknown} password
 */
export const sign_in = async(email, password) => {
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
        throw new HttpError(400, "Email and password are needed");
    }
    check_email_length(email);

    const user = await users.find_by_email(normal_email(email));
    const good = user && await bcrypt.compare(password, user.password);

    if (!user || !good) {
        log.warn("Wrong login try");
        throw new HttpError(401, "Wrong email or password");
    }

    return {
        token: make_token(user),
        user: {id: user.id, name: user.name, email: user.email},
    };
};