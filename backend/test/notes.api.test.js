import {expect} from "chai";
import sinon from "sinon";
import {db} from "../models/index.ts";
import router from "../router/index.js";
import {check_token} from "../middleware/auth.js";
import * as ctrl from "../controller/notes.js";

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

const route = (method, path) => router.stack
    .find((l) => l.route?.path === path && l.route.methods[method])
    ?.route.stack.map((s) => s.handle);

const doc = (over = {}) => ({
    id: "n1", title: "Groceries", content: "milk", user: "u1", __v: 0,
    createdAt: new Date("2026-11-25T10:00:00Z"), updatedAt: new Date("2026-11-25T10:00:00Z"), ...over,
});

const user_req = (over = {}) => ({user: {id: "u1"}, params: {}, body: {}, ...over});

describe("notes API: create", () => {
    afterEach(() => sinon.restore());

    it("POST /notes needs a login before new_note runs", () => {
        expect(route("post", "/notes")).to.deep.equal([check_token, ctrl.new_note]);
    });

    it("answers 201 with the note, without the owner id or __v", async () => {
        sinon.stub(db.Note, "create").callsFake(async (data) => doc(data));
        const res = fake_res();
        await ctrl.new_note(user_req({body: {title: "  Groceries ", content: "milk"}}), res);
        expect(res.code).to.equal(201);
        expect(res.body).to.have.all.keys("id", "title", "content", "createdAt", "updatedAt");
        expect(res.body.title).to.equal("Groceries");
    });

    it("saves the note for the signed in user, not a user sent in the body", async () => {
        const create = sinon.stub(db.Note, "create").callsFake(async (data) => doc(data));
        await ctrl.new_note(user_req({body: {title: "x", user: "someone_else"}}), fake_res());
        expect(create.firstCall.args[0].user).to.equal("u1");
    });

    it("rejects an empty note with 400 and saves nothing", async () => {
        const create = sinon.stub(db.Note, "create");
        let err;
        try {
            await ctrl.new_note(user_req({body: {title: " "}}), fake_res());
        }
        catch (e) {
            err = e;
        }
        expect(err?.status).to.equal(400);
        expect(create.called).to.equal(false);
    });

    it("handles a request with no body", async () => {
        let err;
        try {
            await ctrl.new_note(user_req({body: undefined}), fake_res());
        }
        catch (e) {
            err = e;
        }
        expect(err?.status).to.equal(400);
    });
});
