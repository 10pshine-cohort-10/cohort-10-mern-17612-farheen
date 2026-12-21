import log from "../config/log.js";

/** @typedef {Error & {status?: number, code?: number, type?: string}} HandledError */

/** @type {import("express").ErrorRequestHandler} */
const handle_err = (err, req, res, next) => {
    if (res.headersSent) return next(err);

    const handled_error = /** @type {HandledError} */ (err);
    let code = handled_error.status || 500;
    let msg = handled_error.message;

    // express.json() parse failures can quote the raw request body, so reply with a fixed text
    if (handled_error.type === "entity.parse.failed") {
        code = 400;
        msg = "Invalid JSON";
    }
    if (handled_error.type === "entity.too.large") {
        msg = "This is too large to send";
    }
    if (handled_error.name === "CastError") {
        code = 400;
        msg = "Bad id";
    }
    if (handled_error.name === "ValidationError") {
        code = 400;
        msg = "Some fields are not valid";
    }
    // unique index caught a duplicate that slipped past the find_by_email check (parallel signups)
    if (handled_error.code === 11000) {
        code = 409;
        msg = "This email is already used";
    }

    if (code >= 500) {
        log.error({err: handled_error, path: req.path, status: code}, handled_error.message);
        msg = "Something went wrong";
    }
        
    else {
    log.warn({type: handled_error.name, path: req.path, status: code}, "Request rejected");
}

    res.status(code).json({message: msg});
};

/** @type {import("express").RequestHandler} */
export const not_found = (req, res) => {
    res.status(404).json({message: "Route not found"});
};

export default handle_err;