import {expect} from "chai";
import sinon from "sinon";
import express from "express";
import {db} from "../models/index.ts";
import router from "../router/index.js";
import handle_err, {not_found} from "../middleware/err.js";
import {make_token} from "../services/auth.js";

// PATCH /notes/:id/title-style and GET /notes/title-styles over http, database calls stubbed

/** @typedef {{status: number, body: {message?: string, id?: string, italic?: boolean, underline?: boolean} & Array<{id: string, italic: boolean, underline: boolean}>}} Reply */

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

describe("note title style API", () => {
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

    it("sets the title to normal (not italic)", async () => {
        const update = stub_update({id: note_id, title_italic: false, title_underline: false});
        const res = await call("PATCH", `/api/notes/${note_id}/title-style`, {italic: false});
        expect(res).to.deep.equal({status: 200, body: {id: note_id, italic: false, underline: false}});
        expect(update.firstCall.args[0]).to.deep.equal({_id: note_id, user: owner.id});
        expect(update.firstCall.args[1]).to.deep.equal({$set: {title_italic: false}});
    });

    it("turns underline on together with italic", async () => {
        const update = stub_update({id: note_id, title_italic: true, title_underline: true});
        const res = await call("PATCH", `/api/notes/${note_id}/title-style`, {italic: true, underline: true});
        expect(res.body).to.deep.equal({id: note_id, italic: true, underline: true});
        expect(update.firstCall.args[1]).to.deep.equal({$set: {title_italic: true, title_underline: true}});
    });

    it("rejects other styles and bad values with 400, saving nothing", async () => {
        const update = stub_update(null);
        const cases = [
            [{bold: true}, "Only italic and underline can be changed"],
            [{italic: true, color: "red"}, "Only italic and underline can be changed"],
            [{italic: "yes"}, "italic and underline must be true or false"],
            [{underline: 1}, "italic and underline must be true or false"],
            [{}, "Send italic or underline"],
            [[true], "Send italic or underline"],
        ];
        for (const [body, message] of cases) {
            const res = await call("PATCH", `/api/notes/${note_id}/title-style`, body);
            expect(res, JSON.stringify(body)).to.deep.equal({status: 400, body: {message}});
        }
        expect(update.called).to.equal(false);
    });

    it("blocks another user's note or a missing note with 404", async () => {
        const update = stub_update(null);
        const res = await call("PATCH", `/api/notes/${note_id}/title-style`, {underline: true});
        expect(res).to.deep.equal({status: 404, body: {message: "Note not found"}});
        expect(update.firstCall.args[0]).to.deep.equal({_id: note_id, user: owner.id});
    });

    it("needs a login", async () => {
        const saved = token;
        token = "";
        const res = await call("PATCH", `/api/notes/${note_id}/title-style`, {italic: false});
        token = saved;
        expect(res).to.deep.equal({status: 401, body: {message: "Please log in first"}});
    });

    it("GET lists every note's style; older notes are italic without underline", async () => {
        const find = sinon.stub(db.Note, "find").resolves(/** @type {never} */ ([{id: "a", title_italic: false, title_underline: true}, {id: "b"}]));
        const res = await call("GET", "/api/notes/title-styles");
        expect(res.status).to.equal(200);
        expect(res.body).to.deep.equal([{id: "a", italic: false, underline: true}, {id: "b", italic: true, underline: false}]);
        expect(find.firstCall.args[0]).to.deep.equal({user: owner.id});
    });
});
