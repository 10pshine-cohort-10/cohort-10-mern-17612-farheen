import {expect} from "chai";
import sinon from "sinon";
import express from "express";
import jwt from "jsonwebtoken";
import {io as connect} from "socket.io-client";
import {db} from "../models/index.ts";
import router from "../router/index.js";
import handle_err from "../middleware/err.js";
import {make_token} from "../services/auth.js";
import {start_realtime} from "../realtime/socket.js";

const ali = {id: "64b000000000000000000001", name: "Ali", email: "a@b.co", ver: 0};
const sara = {id: "64b000000000000000000002", name: "Sara", email: "s@b.co", ver: 0};

describe("live updates (Socket.IO)", () => {
    /** @type {import("node:http").Server} */
    let server;
    /** @type {import("socket.io").Server} */
    let live;
    let base = "";
    /** @type {import("socket.io-client").Socket[]} */
    let open = [];

    before(async () => {
        process.env.JWT_SECRET = "test_secret_that_is_long_enough_123456";
        const app = express();
        app.use(express.json());
        app.use("/api", router);
        app.use(handle_err);
        await new Promise((ok) => { server = app.listen(0, () => ok(null)); });
        live = start_realtime(server);
        base = `http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}`;
    });
    after(() => live.close());
    beforeEach(() => {
        /** @type {sinon.SinonStub} */ (/** @type {unknown} */ (sinon.stub(db.User, "findById"))).callsFake(async (id) => [ali, sara].find((u) => u.id === id) ?? null);
    });
    afterEach(() => { open.forEach((s) => s.close()); open = []; sinon.restore(); });

    /** @param {string} token */
    const page = async (token) => {
        const s = connect(base, {auth: {token}, reconnection: false, transports: ["websocket"]});
        open.push(s);
        const result = await new Promise((ok) => { s.on("connect", () => ok("connected")); s.on("connect_error", (e) => ok(e.message)); });
        return {s, result};
    };
    /** @param {string} path @param {unknown} body */
    const post = (path, body) => fetch(`${base}/api${path}`, {method: "POST", body: JSON.stringify(body),
        headers: {"Content-Type": "application/json", Authorization: `Bearer ${make_token(ali)}`}});

    it("refuses a page without a valid token", async () => {
        expect((await page("")).result).to.equal("Please log in first");
        expect((await page("forged")).result).to.equal("Please log in first");
    });

    it("tells the user's own pages after a change, and nobody else", async () => {
        /** @type {sinon.SinonStub} */ (/** @type {unknown} */ (sinon.stub(db.Note, "create"))).callsFake(async (d) => ({id: "n1", ...d}));
        const mine = await page(make_token(ali)), other = await page(make_token(sara));
        let others = 0;
        other.s.onAny(() => { others++; });
        const told = new Promise((ok) => mine.s.on("notes:changed", (...args) => ok(args)));
        expect((await post("/notes", {title: "T", content: "x"})).status).to.equal(201);
        expect(await told).to.deep.equal([]);
        await new Promise((ok) => setTimeout(ok, 50));
        expect(others).to.equal(0);
    });

    it("says nothing when a change is refused", async () => {
        const {s} = await page(make_token(ali));
        let told = 0;
        s.onAny(() => { told++; });
        expect((await post("/notes", {title: "T", content: ""})).status).to.equal(400);
        await new Promise((ok) => setTimeout(ok, 50));
        expect(told).to.equal(0);
    });

    it("log out closes the user's live connections", async () => {
        sinon.stub(db.User, "updateOne").resolves(/** @type {never} */ ({}));
        for (const path of ["/logout", "/LogOut/"]) { // Express takes both
            const {s} = await page(make_token(ali));
            const closed = new Promise((ok) => s.on("disconnect", ok));
            await post(path, {});
            expect(await closed, path).to.equal("io server disconnect");
        }
    });

    it("closes a page's connection when its token expires", async () => {
        const token = jwt.sign({id: ali.id, ver: 0}, /** @type {string} */ (process.env.JWT_SECRET), {expiresIn: 1});
        const {s, result} = await page(token);
        expect(result).to.equal("connected");
        expect(await new Promise((ok) => s.on("disconnect", ok))).to.equal("io server disconnect");
    });
});
