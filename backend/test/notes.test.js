import {expect} from "chai";
import sinon from "sinon";
import {db} from "../models/index.ts";
import {note_problem, add_note} from "../services/notes.js";

/** @typedef {import("../types/index.ts").note_data} note_data */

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
        expect(note_problem("\u{1F600}".repeat(200), "")).to.equal("");
        expect(note_problem("x", "a".repeat(20001))).to.equal("Note is too long (20000 characters max)");
    });

    it("saves a trimmed title for the signed in user", async () => {
        const create = /** @type {import("sinon").SinonStub<[note_data], Promise<note_data>>} */ (/** @type {unknown} */ (sinon.stub(db.Note, "create")));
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
