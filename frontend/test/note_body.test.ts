import {expect} from "chai";
import {check_body, check_note} from "../src/validate.ts";
import {to_plain} from "../src/rich_text.ts";

// the editor's rule, the same order the editor checks in
const problem = (title: string, body: string) => check_note(title, to_plain(body)) || check_body(to_plain(body));

describe("note body is required", () => {
    it("refuses a note with only a title", () => {
        expect(problem("Groceries", "")).to.equal("Write something in the note body");
        expect(problem("Groceries", "   ")).to.equal("Write something in the note body");
    });

    it("refuses a body that is only empty formatting", () => {
        expect(problem("Groceries", "<div><br></div>")).to.equal("Write something in the note body");
        expect(problem("Groceries", '<mark class="hl-yellow">​</mark>')).to.equal("Write something in the note body");
    });

    it("keeps the old message when title and body are both empty", () => {
        expect(problem("", "")).to.equal("Write a title or some text first");
    });

    it("accepts body text, with or without a title", () => {
        expect(problem("Groceries", "milk")).to.equal("");
        expect(problem("", "<b>milk</b>")).to.equal("");
    });

    it("refuses only symbols or emojis, and scripts", () => {
        for (const bad of ["🎉🎉", "!!!", "&amp;&amp;"]) expect(problem("Note", bad), bad).to.equal("Write some words in the note body, not only symbols or emojis");
        for (const ok of ["5 &lt; 6", "done 🎉", "JavaScript: the good parts"]) expect(problem("Note", ok), ok).to.equal("");
        for (const bad of ["<script>alert(1)</script>", "&lt;script&gt;x&lt;/script&gt;", "&lt;img src=x onerror=alert(1)&gt;"]) {
            expect(problem("Note", bad), bad).to.equal("Scripts are not allowed in a note");
        }
        expect(problem("<script>x</script>", "milk")).to.equal("Scripts are not allowed in a note");
    });

    it("checks the title length before the body", () => {
        expect(problem("a".repeat(201), "")).to.equal("Title is too long (200 characters max)");
    });
});
