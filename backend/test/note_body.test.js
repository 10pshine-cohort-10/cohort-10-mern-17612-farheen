import {expect} from "chai";
import sinon from "sinon";
import {db} from "../models/index.ts";
import {add_note, edit_note, body_problem} from "../services/notes.js";

/**
 * what fn threw, or null
 * @param {() => unknown} fn
 * @returns {Promise<(Error & {status?: number}) | null>}
 */
const fails = async (fn) => {
    try {
        await fn();
        return null;
    }
    catch (e) {
        return /** @type {Error & {status?: number}} */ (e);
    }
};

describe("note body is required", () => {
    afterEach(() => sinon.restore());

    it("finds real text, ignoring tags, spaces and empty editor lines", () => {
        expect(body_problem("milk")).to.equal("");
        expect(body_problem("<b>milk</b>")).to.equal("");
        for (const empty of [undefined, "", "   ", "\n\t", "<div><br></div>", "<p></p><br>", "&nbsp;", "​", "<mark class=\"hl-pink\"></mark>"]) {
            expect(body_problem(empty), JSON.stringify(empty)).to.equal("Write something in the note body");
        }
    });

    it("does not create a note with only a title", async () => {
        const create = sinon.stub(db.Note, "create");
        const err = await fails(() => add_note("u1", "Groceries", ""));
        expect(err?.status).to.equal(400);
        expect(err?.message).to.equal("Write something in the note body");
        expect((await fails(() => add_note("u1", "Groceries", "<div><br></div>")))?.status).to.equal(400);
        expect(create.called).to.equal(false);
    });

    it("creates a note that has body text", async () => {
        sinon.stub(db.Note, "create").callsFake(async (/** @type {object} */ d) => /** @type {never} */ ({id: "n1", ...d}));
        expect(await fails(() => add_note("u1", "Groceries", "milk"))).to.equal(null);
        expect(await fails(() => add_note("u1", "", "milk"))).to.equal(null);
    });

    it("does not let an edit empty the body", async () => {
        const update = sinon.stub(db.Note, "findOneAndUpdate");
        const err = await fails(() => edit_note("u1", "n1", "Groceries", "  "));
        expect(err?.message).to.equal("Write something in the note body");
        expect((await fails(() => edit_note("u1", "n1", undefined, "<p></p>")))?.status).to.equal(400);
        expect(update.called).to.equal(false);
    });

    it("still allows an edit that changes only the title", async () => {
        sinon.stub(db.Note, "findOneAndUpdate").resolves(/** @type {never} */ ({id: "n1", title: "New"}));
        expect(await fails(() => edit_note("u1", "n1", "New", undefined))).to.equal(null);
    });
});
