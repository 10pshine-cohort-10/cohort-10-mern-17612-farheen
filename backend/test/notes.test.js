import {expect} from "chai";
import sinon from "sinon";
import {db} from "../models/index.ts";
import {note_problem, add_note, edit_note} from "../services/notes.js";

/** @typedef {import("../types/index.ts").note_data} NewNote */

describe("create note", () => {
    afterEach(() => sinon.restore());

    it("needs a title or some text", () => {
        expect(note_problem(undefined, undefined)).to.equal("Write a title or some text first");
        expect(note_problem("   ", "  ")).to.equal("Write a title or some text first");
        expect(note_problem("Shopping", undefined)).to.equal("");
        expect(note_problem(undefined, "milk, eggs")).to.equal("");
    });

    it("rejects wrong types and too long notes", () => {
        const invalid_title = /** @type {string} */ (/** @type {unknown} */ (5));
        const invalid_content = /** @type {string} */ (/** @type {unknown} */ ({a: 1}));
        expect(note_problem(invalid_title, "x")).to.equal("Title must be text");
        expect(note_problem("x", invalid_content)).to.equal("Content must be text");
        expect(note_problem("a".repeat(201), "")).to.equal("Title is too long (200 characters max)");
        expect(note_problem("a" + "\u{1F600}".repeat(199), "")).to.equal("");
        expect(note_problem("x", "a".repeat(20001))).to.equal("Note is too long (20000 characters max)");
    });

    it("saves a trimmed title for the signed in user", async () => {
        const create = /** @type {import("sinon").SinonStub<[NewNote], Promise<NewNote>>} */ (/** @type {unknown} */ (sinon.stub(db.Note, "create")));
        create.callsFake(async (data) => data);
        const note = await add_note("u1", "  Shopping  ", "milk");
        expect(create.calledOnce).to.equal(true);
        expect(note).to.deep.equal({title: "Shopping", content: "milk", user: "u1"});
    });

    it("does not save a bad note", async () => {
        const create = sinon.stub(db.Note, "create");
        /** @type {(Error & {status?: number}) | undefined} */
        let err;
        try {
            await add_note("u1", "", "");
        }
        catch (e) {
            if (e instanceof Error) err = e;
        }
        expect(err?.status).to.equal(400);
        expect(create.called).to.equal(false);
    });
});

describe("update note", () => {
    afterEach(() => sinon.restore());

    it("updates only the provided title or content", async () => {
        const update = sinon.stub(db.Note, "findOneAndUpdate").resolves(null);

        const title_error = await edit_note("u1", "n1", "  New title  ", undefined).catch((err) => err);
        expect(title_error).to.have.property("status", 404);
        expect(update.firstCall.args[0]).to.deep.equal({_id: "n1", user: "u1"});
        expect(update.firstCall.args[1]).to.deep.equal({$set: {title: "New title"}});

        update.resetHistory();
        const content_error = await edit_note("u1", "n1", undefined, "New content").catch((err) => err);
        expect(content_error).to.have.property("status", 404);
        expect(update.firstCall.args[0]).to.deep.equal({_id: "n1", user: "u1"});
        expect(update.firstCall.args[1]).to.deep.equal({$set: {content: "New content"}});
    });

    it("requires at least one field to update", async () => {
        const update = sinon.stub(db.Note, "findOneAndUpdate");
        const error = await edit_note("u1", "n1", undefined, undefined).catch((err) => err);
        expect(error).to.have.property("status", 400);
        expect(error).to.have.property("message", "Send a title or some text to change");
        expect(update.called).to.equal(false);
    });
});

