import {Server} from "socket.io";
import log from "../config/log.js";
import {read_token, read_user} from "../services/auth.js";

/** @type {Server | null} */
let io = null;

/** @param {string} id */
const room = (id) => `user:${id}`;

/**
 * live updates: every open page of a signed in user joins that user's room
 * @param {import("node:http").Server} server
 * @returns {Server}
 */
export const start_realtime = (server) => {
    io = new Server(server, {cors: {origin: process.env.CLIENT_URL || "http://localhost:5174"}});
    io.use(async(socket, next) => {
        try {
            // same check as the REST API, so a logged out or forged token gets no updates
            const user = await read_user(socket.handshake.auth.token);
            socket.data.user_id = user.id;
            socket.data.ends = read_token(socket.handshake.auth.token).exp * 1000;
            next();
        }
        catch {
            next(new Error("Please log in first"));
        }
    });
    io.on("connection", (socket) => {
        void socket.join(room(socket.data.user_id));
        // the updates stop when the token expires, like the REST API
        const timer = setTimeout(() => socket.disconnect(true), socket.data.ends - Date.now());
        socket.on("disconnect", () => clearTimeout(timer));
        log.info({userId: socket.data.user_id}, "Live updates connected");
    });
    return io;
};

/**
 * after a change is saved, tells the user's open pages to load their notes again.
 * Only the signal is sent, never note text.
 * @param {import("express").Request & {user?: {id: string}}} req
 * @param {import("express").Response} res
 * @param {import("express").NextFunction} next
 */
export const tell_changes = (req, res, next) => {
    if (req.method !== "GET") {
        res.on("finish", () => {
            if (!io || !req.user || res.statusCode >= 400) return;
            const pages = io.in(room(req.user.id));
            if (/^\/logout\/?$/i.test(req.path)) pages.disconnectSockets(true); // the old tokens stopped working
            else pages.emit("notes:changed");
        });
    }
    next();
};
