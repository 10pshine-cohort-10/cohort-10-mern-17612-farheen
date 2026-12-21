import {expect} from "chai";
import sinon from "sinon";
import express from "express";
import {db} from "../models/index.ts";
import router from "../router/index.js";
import handle_err, {not_found} from "../middleware/err.js";
import {make_token} from "../services/auth.js";

// PATCH /notes/:id/labels and GET /notes/labels over http, database calls stubbed

/** @typedef {{status: number, body: {message?: string, id?: string, labels?: string[]} & Array<{id: string, labels: string[]}>}} Reply */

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

// the stub answers with whatever $set it was given, like the database would
const stub_update = () => /** @type {import("sinon").SinonStub} */ (/** @type {unknown} */ (sinon.stub(db.Note, "findOneAndUpdate")))
    .callsFake(async (/** @type {unknown} */ _filter, /** @type {{$set: {labels: string[]}}} */ change) => ({id: note_id, labels: change.$set.labels}));

describe("note labels API", () => {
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

    it("sets labels on the user's note", async () => {
        const update = stub_update();
        const res = await call("PATCH", `/api/notes/${note_id}/labels`, {labels: ["Work", "Ideas"]});
        expect(res).to.deep.equal({status: 200, body: {id: note_id, labels: ["Work", "Ideas"]}});
        expect(update.firstCall.args[0]).to.deep.equal({_id: note_id, user: owner.id});
    });

    it("trims labels and drops case-insensitive duplicates", async () => {
        stub_update();
        const res = await call("PATCH", `/api/notes/${note_id}/labels`, {labels: ["  Work ", "work", "WORK", "Home"]});
        expect(res.body.labels).to.deep.equal(["Work", "Home"]);
    });

    it("clears all labels with an empty list", async () => {
        stub_update();
        const res = await call("PATCH", `/api/notes/${note_id}/labels`, {labels: []});
        expect(res).to.deep.equal({status: 200, body: {id: note_id, labels: []}});
    });

    it("accepts 30 characters and 10 labels, the limits", async () => {
        stub_update();
        const ten = Array.from({length: 10}, (_, i) => "l".repeat(i + 1));
        expect((await call("PATCH", `/api/notes/${note_id}/labels`, {labels: ["a".repeat(30)]})).status).to.equal(200);
        expect((await call("PATCH", `/api/notes/${note_id}/labels`, {labels: ten})).status).to.equal(200);
    });

    it("rejects invalid labels with 400 and saves nothing", async () => {
        const update = stub_update();
        const cases = [
            [{labels: ["a".repeat(31)]}, "A label can have at most 30 characters"],
            [{labels: Array.from({length: 11}, (_, i) => `l${i}`)}, "A note can have at most 10 labels"],
            [{labels: [" "]}, "A label cannot be empty"],
            [{labels: ["ok", 5]}, "labels must be a list of text"],
            [{labels: "Work"}, "labels must be a list of text"],
            [{labels: null}, "labels must be a list of text"],
            [{labels: ["Work"], title: "x"}, "Only labels can be changed"],
            [{}, "Only labels can be changed"],
            [["Work"], "Send labels"],
        ];
        for (const [body, message] of cases) {
            const res = await call("PATCH", `/api/notes/${note_id}/labels`, body);
            expect(res, JSON.stringify(body)).to.deep.equal({status: 400, body: {message}});
        }
        expect(update.called).to.equal(false);
    });

    it("refuses a new label with numbers, symbols or a script", async () => {
        const update = stub_update();
        sinon.stub(db.Note, "find").resolves(/** @type {never} */ ([]));
        for (const label of ["Work2", "#work", "<script>alert(1)</script>"]) {
            const res = await call("PATCH", `/api/notes/${note_id}/labels`, {labels: [label]});
            expect(res, label).to.deep.equal({status: 400, body: {message: "Use only letters and spaces in a label"}});
        }
        expect(update.called).to.equal(false);
    });

    it("blocks another user's note or a missing note with 404", async () => {
        const update = sinon.stub(db.Note, "findOneAndUpdate").resolves(null);
        const res = await call("PATCH", `/api/notes/${note_id}/labels`, {labels: ["Work"]});
        expect(res).to.deep.equal({status: 404, body: {message: "Note not found"}});
        expect(update.firstCall.args[0]).to.deep.equal({_id: note_id, user: owner.id});
    });

    it("needs a login", async () => {
        const saved = token;
        token = "";
        const res = await call("PATCH", `/api/notes/${note_id}/labels`, {labels: ["Work"]});
        token = saved;
        expect(res).to.deep.equal({status: 401, body: {message: "Please log in first"}});
    });

    it("GET /notes/labels lists the labels of the user's notes, [] when unset", async () => {
        const find = sinon.stub(db.Note, "find").resolves(/** @type {never} */ ([{id: "a", labels: ["Work"]}, {id: "b"}]));
        const res = await call("GET", "/api/notes/labels");
        expect(res.status).to.equal(200);
        expect(res.body).to.deep.equal([{id: "a", labels: ["Work"]}, {id: "b", labels: []}]);
        expect(find.firstCall.args[0]).to.deep.equal({user: owner.id});
    });
});
