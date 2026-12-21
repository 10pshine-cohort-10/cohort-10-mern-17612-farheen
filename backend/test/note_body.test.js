import {expect} from "chai";
import sinon from "sinon";
import {db} from "../models/index.ts";
import {add_note, edit_note, body_problem, note_problem} from "../services/notes.js";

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

    it("refuses a title of only numbers or symbols, on create and edit", async () => {
        const create = sinon.stub(db.Note, "create");
        const update = sinon.stub(db.Note, "findOneAndUpdate");
        for (const title of ["12345", " 12/12 ", "٣٤", "!!!", "🎉"]) {
            expect((await fails(() => add_note("u1", title, "milk")))?.message, title).to.equal("Title needs some text, not only numbers, symbols or emojis");
            expect((await fails(() => edit_note("u1", "n1", title, undefined)))?.status, title).to.equal(400);
        }
        expect(create.called || update.called).to.equal(false);
        for (const title of ["Budget 2026", "اردو 1", "Party 🎉", ""]) expect(note_problem(title, "milk"), title).to.equal("");
    });

    it("refuses a body of only symbols or emojis", () => {
        for (const bad of ["🎉🎉", "!!!", "&amp;&amp;", "<b>***</b>", "&#128512;", "&#x1F600;", "&#9999999;"]) expect(body_problem(bad), bad).to.equal("Write some words in the note body, not only symbols or emojis");
        for (const ok of ["5 &lt; 6", "0300 1234567", "سلام", "done 🎉", "&eacute;", "&#233;", "&#xE9;"]) expect(body_problem(ok), ok).to.equal("");
    });

    it("refuses scripts in the title or body, typed or sent as HTML", () => {
        for (const bad of ["<script>alert(1)</script>", "&lt;script&gt;alert(1)&lt;/script&gt;", "x < SCRIPT src=a>", "<img src=x onerror=alert(1)>",
            "<b onclick=alert(1)>x</b>", "<a href=\"javascript:alert(1)\">x</a>", "<iframe src=x>", "<a title=\"<\" onclick=alert(1)>x</a>", "<div>a</div><b\nonclick=alert(1)>x</b>"]) {
            expect(note_problem("Note", bad), bad).to.equal("Scripts are not allowed in a note");
            expect(note_problem(bad, "milk"), bad).to.equal("Scripts are not allowed in a note");
        }
        for (const ok of ["JavaScript: the good parts", "one = 1 and on time = yes", "5 &lt; 6 &amp; 7 &gt; 2", "<mark class=\"hl-pink\">my script</mark>",
            "a < b; oncall = 1", "<div>a &lt; b; oncall = 1</div>"]) {
            expect(note_problem("Note", ok), ok).to.equal("");
        }
        const start = Date.now();
        note_problem("Note", "<on ".repeat(5000));
        expect(Date.now() - start, "a long hostile body is checked quickly").to.be.below(500);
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
