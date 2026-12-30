import {expect} from "chai";
import sinon from "sinon";
import express from "express";
import {db} from "../models/index.ts";
import router from "../router/index.js";
import handle_err, {not_found} from "../middleware/err.js";
import {make_token} from "../services/auth.js";

// GET /labels and PUT /labels (the Labels page) over http, database calls stubbed

/** @typedef {{status: number, body: {message?: string, labels?: string[]}}} Reply */

const owner = {id: "64b000000000000000000001", name: "Ali", email: "ali@example.com", ver: 0, labels: ["Work", "Home"]};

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

// the stub saves whatever $set it is given, like the database would
const stub_save = () => /** @type {import("sinon").SinonStub} */ (/** @type {unknown} */ (sinon.stub(db.User, "findByIdAndUpdate")))
    .callsFake(async (/** @type {string} */ id, /** @type {{$set: {labels: string[]}}} */ change) => ({id, labels: change.$set.labels}));

describe("user labels API (Labels page)", () => {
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

    it("GET returns the signed in user's labels", async () => {
        expect(await call("GET", "/api/labels")).to.deep.equal({status: 200, body: {labels: ["Work", "Home"]}});
    });

    it("PUT saves the list for the signed in user only, cleaned", async () => {
        const save = stub_save();
        const res = await call("PUT", "/api/labels", {labels: [" Travel ", "travel", "Work"]});
        expect(res).to.deep.equal({status: 200, body: {labels: ["Travel", "Work"]}});
        expect(save.firstCall.args[0]).to.equal(owner.id);
    });

    it("PUT with an empty list removes every label", async () => {
        stub_save();
        expect(await call("PUT", "/api/labels", {labels: []})).to.deep.equal({status: 200, body: {labels: []}});
    });

    it("accepts 30 characters and 100 labels, the limits", async () => {
        stub_save();
        expect((await call("PUT", "/api/labels", {labels: ["a".repeat(30)]})).status).to.equal(200);
        expect((await call("PUT", "/api/labels", {labels: Array.from({length: 100}, (_, i) => "a".repeat(i % 10 + 1) + "b".repeat(Math.floor(i / 10) + 1))})).status).to.equal(200);
    });

    it("rejects invalid lists with 400 and saves nothing", async () => {
        const save = stub_save();
        const cases = [
            [{labels: ["a".repeat(31)]}, "A label can have at most 30 characters"],
            [{labels: Array.from({length: 101}, (_, i) => `l${i}`)}, "You can keep at most 100 labels"],
            [{labels: [""]}, "A label cannot be empty"],
            [{labels: [1]}, "labels must be a list of text"],
            [{labels: "Work"}, "labels must be a list of text"],
            [{labels: [], name: "x"}, "Only labels can be changed"],
            [["Work"], "Send labels"],
        ];
        for (const [body, message] of cases) {
            const res = await call("PUT", "/api/labels", body);
            expect(res, JSON.stringify(body)).to.deep.equal({status: 400, body: {message}});
        }
        expect(save.called).to.equal(false);
    });

    it("takes only letters and spaces in a new label, and no scripts", async () => {
        const save = stub_save();
        sinon.stub(db.Note, "find").resolves(/** @type {never} */ ([]));
        for (const label of ["Work 2", "123", "C++", "a_b", "a.b", "<script>alert(1)</script>", "😀"]) {
            const res = await call("PUT", "/api/labels", {labels: ["Work", label]});
            expect(res, label).to.deep.equal({status: 400, body: {message: "Use only letters and spaces in a label"}});
        }
        expect(save.called).to.equal(false);
        expect((await call("PUT", "/api/labels", {labels: ["To do", "اردو", "Café"]})).status).to.equal(200);
    });

    it("keeps old labels that have numbers, from the list or from a note", async () => {
        stub_save();
        sinon.stub(db.Note, "find").resolves(/** @type {never} */ ([{id: "a", labels: ["2025"]}]));
        owner.labels.push("Q4");
        const res = await call("PUT", "/api/labels", {labels: ["Q4", "2025", "Travel"]});
        owner.labels.pop();
        expect(res).to.deep.equal({status: 200, body: {labels: ["Q4", "2025", "Travel"]}});
    });

    it("needs a login", async () => {
        const saved = token;
        token = "";
        const res = await call("PUT", "/api/labels", {labels: ["x"]});
        token = saved;
        expect(res).to.deep.equal({status: 401, body: {message: "Please log in first"}});
    });
});
