import {expect} from "chai";
import sinon from "sinon";
import express from "express";
import {db} from "../models/index.ts";
import {note_colors} from "../models/note.ts";
import router from "../router/index.js";
import handle_err, {not_found} from "../middleware/err.js";
import {make_token} from "../services/auth.js";

// PATCH /notes/:id/color and GET /notes/colors over http, database calls stubbed

/** @typedef {{status: number, body: {message?: string, id?: string, color?: string} & Array<{id: string, color: string}>}} Reply */

const owner = {id: "64b000000000000000000001", name: "Ali", email: "ali@example.com", ver: 0};
const note_id = "64b0000000000000000000aa";

/** @type {import("node:http").Server} */
let server;
let base = "";
let token = "";

/**
 * @param {string} method
 * @param {string} path
 * @param {unknown} [body]
 * @returns {Promise<Reply>}
 */
const call = async(method, path, body) => {
    const res = await fetch(base + path, {
        method,
        headers: {"Content-Type": "application/json", Authorization: `Bearer ${token}`},
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    return {status: res.status, body: await res.json()};
};

/** @param {object | null} result */
const stub_update = (result) => sinon.stub(db.Note, "findOneAndUpdate").resolves(/** @type {never} */ (result));

describe("note color API", () => {
    before(async () => {
        process.env.JWT_SECRET = "test_secret_that_is_long_enough_123456";
        token = make_token(owner);
        const app = express();
        app.use(express.json());
        app.use("/api", router);
        app.use("/api", not_found);
        app.use(handle_err);
        await new Promise((ok) => { server = app.listen(0, () => ok(null)); });
        const addr = /** @type {import("node:net").AddressInfo} */ (server.address());
        base = `http://127.0.0.1:${addr.port}`;
    });
    after(() => server.close());
    beforeEach(() => sinon.stub(db.User, "findById").resolves(/** @type {never} */ (owner)));
    afterEach(() => sinon.restore());

    it("has default plus the listed colors", () => {
        expect(note_colors[0]).to.equal("default");
        expect(note_colors).to.have.length(8);
    });

    it("sets every listed color on the user's note", async () => {
        for (const color of note_colors) {
            const update = stub_update({id: note_id, color});
            const res = await call("PATCH", `/api/notes/${note_id}/color`, {color});
            expect(res, color).to.deep.equal({status: 200, body: {id: note_id, color}});
            expect(update.firstCall.args[0]).to.deep.equal({_id: note_id, user: owner.id});
            expect(update.firstCall.args[1]).to.deep.equal({$set: {color}});
            sinon.restore();
            sinon.stub(db.User, "findById").resolves(/** @type {never} */ (owner));
        }
    });

    it("rejects invalid colors and other fields with 400, saving nothing", async () => {
        const update = stub_update(null);
        const list = `Color must be one of: ${note_colors.join(", ")}`;
        const cases = [
            [{color: "red"}, list],
            [{color: "Coral"}, list],
            [{color: ""}, list],
            [{color: 3}, list],
            [{color: null}, list],
            [{color: "#ff0000"}, list],
            [{color: "coral", title: "x"}, "Only color can be changed"],
            [{important: true}, "Only color can be changed"],
            [{}, "Only color can be changed"],
            [["coral"], "Send a color"],
        ];
        for (const [body, message] of cases) {
            const res = await call("PATCH", `/api/notes/${note_id}/color`, body);
            expect(res, JSON.stringify(body)).to.deep.equal({status: 400, body: {message}});
        }
        expect(update.called).to.equal(false);
    });

    it("blocks another user's note or a missing note with 404", async () => {
        const update = stub_update(null);
        const res = await call("PATCH", `/api/notes/${note_id}/color`, {color: "mint"});
        expect(res).to.deep.equal({status: 404, body: {message: "Note not found"}});
        expect(update.firstCall.args[0]).to.deep.equal({_id: note_id, user: owner.id});
    });

    it("needs a login", async () => {
        const saved = token;
        token = "";
        const res = await call("PATCH", `/api/notes/${note_id}/color`, {color: "mint"});
        token = saved;
        expect(res).to.deep.equal({status: 401, body: {message: "Please log in first"}});
    });

    it("GET /notes/colors lists the colors of the user's notes, default when unset", async () => {
        const find = sinon.stub(db.Note, "find").resolves(/** @type {never} */ ([{id: "a", color: "sky"}, {id: "b"}]));
        const res = await call("GET", "/api/notes/colors");
        expect(res.status).to.equal(200);
        expect(res.body).to.deep.equal([{id: "a", color: "sky"}, {id: "b", color: "default"}]);
        expect(find.firstCall.args[0]).to.deep.equal({user: owner.id});
    });
});
