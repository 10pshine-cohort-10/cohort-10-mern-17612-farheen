import {expect} from "chai";
import sinon from "sinon";
import {db} from "../models/index.ts";
import {import_max, import_notes} from "../services/import_notes.js";

/** @param {unknown} s */
const stub_of = (s) => /** @type {sinon.SinonStub} */ (s);
/** @type {sinon.SinonStub} */
let insert;
/** @param {object[]} list */
const have = (list) => stub_of(sinon.stub(db.Note, "find")).callsFake((_q, fields) => (fields ? Promise.resolve(list) : {sort: async () => list}));
/** @param {unknown} body */
const problem = async (body) => {
    try { await import_notes("u1", body, []); return ""; }
    catch (e) { return /** @type {Error} */ (e).message; }
};

describe("import notes", () => {
    beforeEach(() => { insert = stub_of(sinon.stub(db.Note, "insertMany")).resolves([]); });
    afterEach(() => sinon.restore());

    it("keeps text, look, labels and dates, and always uses the signed in user", async () => {
        have([]);
        const res = await import_notes("u1", {notes: [{title: " Trip ", content: "<b>pack</b>", color: "mint", important: true, archived: true, labels: ["Work"],
            title_italic: false, title_underline: true, createdAt: "2026-01-02T00:00:00.000Z", updatedAt: "2026-01-03T00:00:00.000Z", user: "someone", _id: "x"}]}, []);
        expect(res).to.deep.equal({imported: 1, skipped: []});
        expect(insert.firstCall.args[0]).to.deep.equal([{title: "Trip", content: "<b>pack</b>", user: "u1", labels: ["Work"], important: true, archived: true,
            color: "mint", title_italic: false, title_underline: true, createdAt: new Date("2026-01-02"), updatedAt: new Date("2026-01-03")}]);
    });

    it("skips bad notes and ones already there, with the reason, and saves the rest", async () => {
        have([{title: "Old", content: "same"}]);
        const res = await import_notes("u1", {notes: [{title: "Good", content: "text"}, {title: "123", content: "x"}, {title: "T", content: "<script>x</script>"},
            {title: "Old", content: "same"}, {title: "Good", content: "text"}, null, {title: "T", content: "x", labels: ["a1"]}, {title: {$gt: ""}, content: "x"}]}, []);
        expect(res.imported).to.equal(1);
        expect(res.skipped).to.deep.equal([
            {note: 2, reason: "Title needs some text, not only numbers, symbols or emojis"}, {note: 3, reason: "Scripts are not allowed in a note"},
            {note: 4, reason: "Already in your notes"}, {note: 5, reason: "Already in your notes"}, {note: 6, reason: "Not a note"},
            {note: 7, reason: "Use only letters and spaces in a label"}, {note: 8, reason: "Title must be text"}]);
        expect(insert.firstCall.args[0]).to.have.length(1);
    });

    it("replaces broken or future dates and unknown colors", async () => {
        have([]);
        await import_notes("u1", {notes: [{title: "T", content: "x", color: "red", createdAt: "nope", updatedAt: "2999-01-01"}]}, []);
        const [note] = insert.firstCall.args[0];
        expect(note.color).to.equal("default");
        expect(Math.abs(Date.now() - note.createdAt)).to.be.below(2000);
        expect(Math.abs(Date.now() - note.updatedAt)).to.be.below(2000);
    });

    it("refuses files that are not an export, empty or too big, and saves nothing", async () => {
        have([]);
        for (const bad of [undefined, null, [], {}, {notes: "x"}]) expect(await problem(bad)).to.equal("This is not a Quick Notes export file");
        expect(await problem({notes: []})).to.equal("The file has no notes");
        expect(await problem({notes: Array(import_max + 1).fill({})})).to.equal("A file can have at most 1000 notes");
        expect(insert.called).to.equal(false);
    });
});
