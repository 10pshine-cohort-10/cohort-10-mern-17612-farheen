import {expect} from "chai";
import sinon from "sinon";
import express from "express";
import bcrypt from "bcryptjs";
import {db} from "../models/index.ts";
import router from "../router/index.js";
import handle_err, {not_found} from "../middleware/err.js";

// real router and error handler over http, only the database calls are stubbed.
// /signup and /login share one limit of 10 tries per run, so this file stays under it.

/** @typedef {{status: number, body: {message?: string, token?: string, id?: string, email?: string, user?: {email: string}}}} Reply */

const strong = "Abcdef1!";
const user_doc = {id: "u1", name: "Ali", email: "ali@example.com", password: "", ver: 0};

/** @type {import("node:http").Server} */
let server;
let base = "";

/**
 * @param {string} path
 * @param {{method?: string, body?: object, token?: string}} [opt]
 * @returns {Promise<Reply>}
 */
const call = async(path, {method = "POST", body, token} = {}) => {
    /** @type {Record<string, string>} */
    const headers = {"Content-Type": "application/json"};
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(base + path, {method, headers, body: body ? JSON.stringify(body) : undefined});
    return {status: res.status, body: await res.json()};
};

/** @param {object | null} found what findOne(...).select() resolves to */
const stub_find_email = (found) => sinon.stub(db.User, "findOne").returns(
    /** @type {ReturnType<typeof db.User.findOne>} */ (/** @type {unknown} */ ({select: sinon.stub().resolves(found)})),
);

describe("auth API over http", () => {
    before(async () => {
        process.env.JWT_SECRET = "test_secret_that_is_long_enough_123456";
        user_doc.password = await bcrypt.hash(strong, 4);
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
    afterEach(() => sinon.restore());

    describe("positive", () => {
        it("signs up with valid data", async () => {
            stub_find_email(null);
            const create = sinon.stub(db.User, "create").resolves(/** @type {never} */ (user_doc));
            const res = await call("/api/signup", {body: {name: "Ali", email: "Ali@Example.com", password: strong, confirmPassword: strong}});
            expect(res.status).to.equal(201);
            expect(res.body).to.deep.equal({id: "u1", name: "Ali", email: "ali@example.com"});
            expect(create.firstCall.args[0]).to.include({email: "ali@example.com"});
        });

        it("logs in with the same account, then logs out", async () => {
            stub_find_email(user_doc);
            const login = await call("/api/login", {body: {email: "ali@example.com", password: strong}});
            expect(login.status).to.equal(200);
            expect(login.body.token).to.be.a("string");
            expect(login.body.user).to.deep.equal({id: "u1", name: "Ali", email: "ali@example.com"});

            sinon.stub(db.User, "findById").resolves(/** @type {never} */ (user_doc));
            const bump = sinon.stub(db.User, "updateOne").resolves(/** @type {never} */ ({}));
            const out = await call("/api/logout", {token: login.body.token});
            expect(out.status).to.equal(200);
            expect(out.body).to.deep.equal({message: "Logged out"});
            expect(bump.calledOnce).to.equal(true);
        });
    });

    describe("negative", () => {
        it("login with a wrong password: 401", async () => {
            stub_find_email(user_doc);
            const res = await call("/api/login", {body: {email: "ali@example.com", password: "Wrong123!"}});
            expect(res).to.deep.equal({status: 401, body: {message: "Wrong email or password"}});
        });

        it("login with an unknown email: 401 with the same text", async () => {
            stub_find_email(null);
            const res = await call("/api/login", {body: {email: "nobody@example.com", password: strong}});
            expect(res).to.deep.equal({status: 401, body: {message: "Wrong email or password"}});
        });

        it("sign up with an email already used: 409", async () => {
            stub_find_email(user_doc);
            const create = sinon.stub(db.User, "create");
            const res = await call("/api/signup", {body: {name: "Ali", email: "ali@example.com", password: strong, confirmPassword: strong}});
            expect(res).to.deep.equal({status: 409, body: {message: "This email is already used"}});
            expect(create.called).to.equal(false);
        });

        it("login with missing fields: 400", async () => {
            const res = await call("/api/login", {body: {email: "ali@example.com"}});
            expect(res).to.deep.equal({status: 400, body: {message: "Email and password are needed"}});
        });

        it("sign up with missing fields: 400", async () => {
            const res = await call("/api/signup", {body: {}});
            expect(res).to.deep.equal({status: 400, body: {message: "Name needs 2 to 50 characters"}});
        });

        it("sign up with an invalid email: 400", async () => {
            const res = await call("/api/signup", {body: {name: "Ali", email: "ali@nowhere", password: strong, confirmPassword: strong}});
            expect(res).to.deep.equal({status: 400, body: {message: "Email is not valid"}});
        });

        it("sign up with a too short password: 400", async () => {
            const res = await call("/api/signup", {body: {name: "Ali", email: "ali@example.com", password: "Ab1!", confirmPassword: "Ab1!"}});
            expect(res).to.deep.equal({status: 400, body: {message: "Password needs at least 8 characters"}});
        });

        it("GET /api/notes without a token: 401", async () => {
            const res = await call("/api/notes", {method: "GET"});
            expect(res).to.deep.equal({status: 401, body: {message: "Please log in first"}});
        });
    });
});
