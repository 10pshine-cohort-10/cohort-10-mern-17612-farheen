import {expect} from "chai";
import sinon from "sinon";
import {db} from "../models/index.ts";
import router from "../router/index.js";
import {check_token} from "../middleware/auth.js";
import * as ctrl from "../controller/notes.js";

/**
 * @typedef {import("../types/index.ts").note_data} NewNote
 * @typedef {import("../types/index.ts").note_view} note_view
 * @typedef {import("../types/index.ts").note_body} note_body
 * @typedef {note_view & {user: string, __v: number}} NoteFixture  a saved note as the database returns it
 * @typedef {{user: {id: string}, params: Record<string, string>, body: (note_body & {user?: unknown}) | undefined}} FakeReq
 * @typedef {{code: number, body: Partial<note_view> | undefined, status(c: number): FakeRes, json(b: Partial<note_view>): FakeRes}} FakeRes
 * @typedef {"get" | "post" | "put" | "patch" | "delete"} HttpMethod
 */

/** @returns {FakeRes} */
const fake_res = () => ({
    code: 200,
    body: undefined,
    status(c) {
        this.code = c;
        return this;
    },
    json(b) {
        this.body = b;
        return this;
    },
});

/**
 * Finds the handlers of one route, in the order Express runs them.
 * @param {HttpMethod} method
 * @param {string} path
 * @returns {Function[] | undefined}
 */
const route = (method, path) => {
    // Express's router types omit the runtime route.methods field used by this helper.
    const stack = /** @type {any} */ (router).stack;
    return stack
        .find((/** @type {{route?: {path?: string; methods: Record<HttpMethod, boolean>; stack: Array<{handle: Function}>}}} */ l) => l.route?.path === path && l.route.methods[method])
        ?.route.stack.map((/** @type {{handle: Function}} */ s) => s.handle);
};

/**
 * @param {Partial<NoteFixture>} [over]
 * @returns {NoteFixture}
 */
const doc = (over = {}) => ({
    id: "n1", title: "Groceries", content: "milk", user: "u1", __v: 0,
    createdAt: new Date("2026-11-25T10:00:00Z"), updatedAt: new Date("2026-11-25T10:00:00Z"), ...over,
});

/**
 * @param {Partial<FakeReq>} [over]
 * @returns {FakeReq}
 */
const user_req = (over = {}) => ({user: {id: "u1"}, params: {}, body: {}, ...over});

// the fakes only have the parts the controller reads, so they are cast once here
/** @param {FakeReq} r */
const as_req = (r) => /** @type {Parameters<typeof ctrl.new_note>[0]} */ (/** @type {unknown} */ (r));
/** @param {FakeRes} r */
const as_res = (r) => /** @type {Parameters<typeof ctrl.new_note>[1]} */ (/** @type {unknown} */ (r));

describe("notes API: create", () => {
    afterEach(() => sinon.restore());

    it("POST /notes needs a login before new_note runs", () => {
        expect(route("post", "/notes")).to.deep.equal([check_token, ctrl.new_note]);
    });

    it("answers 201 with the note, without the owner id or __v", async () => {
        const create = /** @type {import("sinon").SinonStub<[NewNote], Promise<NoteFixture>>} */ (/** @type {unknown} */ (sinon.stub(db.Note, "create")));
        create.callsFake(async (data) => doc(data));
        const res = fake_res();
        await ctrl.new_note(as_req(user_req({body: {title: "  Groceries ", content: "milk"}})), as_res(res));
        expect(res.code).to.equal(201);
        expect(res.body).to.have.all.keys("id", "title", "content", "createdAt", "updatedAt");
        expect(res.body?.title).to.equal("Groceries");
    });

    it("saves the note for the signed in user, not a user sent in the body", async () => {
        const create = /** @type {import("sinon").SinonStub<[NewNote], Promise<NoteFixture>>} */ (/** @type {unknown} */ (sinon.stub(db.Note, "create")));
        create.callsFake(async (data) => doc(data));
        await ctrl.new_note(as_req(user_req({body: {title: "x", content: "text", user: "someone_else"}})), as_res(fake_res()));
        expect(create.firstCall.args[0].user).to.equal("u1");
    });

    it("rejects an empty note with 400 and saves nothing", async () => {
        const create = sinon.stub(db.Note, "create");
        /** @type {(Error & {status?: number}) | undefined} */
        let err;
        try {
            await ctrl.new_note(as_req(user_req({body: {title: " "}})), as_res(fake_res()));
        }
        catch (e) {
            if (e instanceof Error) err = e;
        }
        expect(err?.status).to.equal(400);
        expect(create.called).to.equal(false);
    });

    it("handles a request with no body", async () => {
        /** @type {(Error & {status?: number}) | undefined} */
        let err;
        try {
            await ctrl.new_note(as_req(user_req({body: undefined})), as_res(fake_res()));
        }
        catch (e) {
            if (e instanceof Error) err = e;
        }
        expect(err?.status).to.equal(400);
    });
});

