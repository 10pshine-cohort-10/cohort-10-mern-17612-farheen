import {expect} from "chai";
import sinon from "sinon";
import express from "express";
import {db} from "../models/index.ts";
import router from "../router/index.js";
import handle_err, {not_found} from "../middleware/err.js";
import {make_token} from "../services/auth.js";

// PATCH /notes/:id/flags and GET /notes/flags over http, database calls stubbed

/** @typedef {{status: number, body: {message?: string, id?: string, important?: boolean, pinned?: boolean} & Array<{id: string, important: boolean, pinned: boolean}>}} Reply */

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

describe("note flags API", () => {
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

    it("sets important on the user's note", async () => {
        const update = stub_update({id: note_id, important: true, pinned: false});
        const res = await call("PATCH", `/api/notes/${note_id}/flags`, {important: true});
        expect(res).to.deep.equal({status: 200, body: {id: note_id, important: true, pinned: false}});
        expect(update.firstCall.args[0]).to.deep.equal({_id: note_id, user: owner.id});
        expect(update.firstCall.args[1]).to.deep.equal({$set: {important: true}});
    });

    it("sets pinned on the user's note", async () => {
        const update = stub_update({id: note_id, important: false, pinned: true});
        const res = await call("PATCH", `/api/notes/${note_id}/flags`, {pinned: true});
        expect(res).to.deep.equal({status: 200, body: {id: note_id, important: false, pinned: true}});
        expect(update.firstCall.args[1]).to.deep.equal({$set: {pinned: true}});
    });

    it("sets both and can turn a flag off", async () => {
        const update = stub_update({id: note_id, important: false, pinned: true});
        const res = await call("PATCH", `/api/notes/${note_id}/flags`, {important: false, pinned: true});
        expect(res.status).to.equal(200);
        expect(update.firstCall.args[1]).to.deep.equal({$set: {important: false, pinned: true}});
    });

    it("rejects invalid values with 400 and saves nothing", async () => {
        const update = stub_update(null);
        const cases = [
            [{important: "yes"}, "important and pinned must be true or false"],
            [{pinned: 1}, "important and pinned must be true or false"],
            [{important: null}, "important and pinned must be true or false"],
            [{title: "changed"}, "Only important and pinned can be changed"],
            [{important: true, user: "someone"}, "Only important and pinned can be changed"],
            [{}, "Send important or pinned"],
            [[true], "Send important or pinned"],
        ];
        for (const [body, message] of cases) {
            const res = await call("PATCH", `/api/notes/${note_id}/flags`, body);
            expect(res, JSON.stringify(body)).to.deep.equal({status: 400, body: {message}});
        }
        expect(update.called).to.equal(false);
    });

    it("blocks another user's note or a missing note with 404", async () => {
        // the filter has the signed in user's id, so another user's note is not found
        const update = stub_update(null);
        const res = await call("PATCH", `/api/notes/${note_id}/flags`, {pinned: true});
        expect(res).to.deep.equal({status: 404, body: {message: "Note not found"}});
        expect(update.firstCall.args[0]).to.deep.equal({_id: note_id, user: owner.id});
    });

    it("needs a login", async () => {
        const saved = token;
        token = "";
        const res = await call("PATCH", `/api/notes/${note_id}/flags`, {pinned: true});
        token = saved;
        expect(res).to.deep.equal({status: 401, body: {message: "Please log in first"}});
    });

    it("GET /notes/flags lists the flags of the user's notes only", async () => {
        const find = sinon.stub(db.Note, "find").resolves(/** @type {never} */ ([{id: "a", important: true, pinned: false}, {id: "b"}]));
        const res = await call("GET", "/api/notes/flags");
        expect(res.status).to.equal(200);
        expect(res.body).to.deep.equal([{id: "a", important: true, pinned: false}, {id: "b", important: false, pinned: false}]);
        expect(find.firstCall.args[0]).to.deep.equal({user: owner.id});
    });
});
