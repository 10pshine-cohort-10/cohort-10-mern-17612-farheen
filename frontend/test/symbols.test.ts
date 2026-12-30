import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {Note} from "../src/api";
import NoteList from "../src/component/NoteList.tsx";
import {is_rich, sanitize, to_plain} from "../src/rich_text.ts";
import {search_notes} from "../src/search_notes.ts";

const note = (content: string): Note =>
    ({id: "n1", title: "Symbols", content, createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z"});
// what the editor saves for: 5 < 6 & 7 <b>x</b>
const saved = "5 &lt; 6 &amp; 7 &lt;b&gt;x&lt;/b&gt;";

describe("notes with & < > and no formatting", () => {
    it("read back as the text that was typed, and saving again changes nothing", () => {
        expect(is_rich(saved)).to.equal(true);
        expect(to_plain(saved)).to.equal("5 < 6 & 7 <b>x</b>");
        expect(sanitize(saved)).to.equal(saved);
    });

    it("show the symbols on the card, not their codes, and never as a tag", () => {
        const html = renderToStaticMarkup(createElement(NoteList, {notes: [note(saved)], onOpen: () => {}}));
        expect(html).to.include(saved);
        expect(html).not.to.include("&amp;amp;");
        expect(html).not.to.include("<b>");
    });

    it("leaves old plain notes with a bare & as plain text", () => {
        expect(is_rich("salt & pepper")).to.equal(false);
        expect(is_rich("&amp; <script>x</script>")).to.equal(false);
    });

    it("search reads the text, not the codes or tags", () => {
        const list = [note(`<div>${saved}</div>`)];
        expect(search_notes(list, "6 & 7", "newest")).to.have.length(1);
        for (const hidden of ["amp", "div", "&lt;"]) expect(search_notes(list, hidden, "newest"), hidden).to.have.length(0);
    });
});
