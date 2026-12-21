/** @jest-environment jsdom */
import {Packer} from "docx";
import {strFromU8, unzipSync} from "fflate";
import type {Note} from "../src/api";
import {notes_document} from "../src/note_docx.ts";
import {notes_text} from "../src/note_file.ts";

const note = (title: string, content: string): Note => ({id: "n", title, content, createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z"});
const xml = async (...notes: Note[]) => {
    const files = unzipSync(new Uint8Array(await Packer.toBuffer(notes_document(notes))));
    return strFromU8(files["word/document.xml"]);
};
// each paragraph's own text, with | for a line break inside it
const lines = (x: string) => [...x.matchAll(/<w:p>.*?<\/w:p>|<w:p\/>/gs)].map(([p]) => p.replace(/<w:br\/>/g, "|").replace(/<[^>]*>/g, ""));

describe("Word export", () => {
    it("keeps the title, every line and the text exactly", async () => {
        const x = await xml(note("Plan & <go>", "one<div>two</div><div><br></div><div>a &amp; b &lt;c&gt;</div>"), note("", "old\nplain note"));
        expect(lines(x)).toEqual(["Plan &amp; &lt;go&gt;", "one", "two", "", "a &amp; b &lt;c&gt;", "Untitled", "old|plain note"]);
    });

    it("keeps bold, italic, underline, strike, sizes and picked colors", async () => {
        const x = await xml(note("T", '<b>b</b><i>i</i><u>u</u><s>s</s><span class="fs-huge"><span class="ff-georgia">h</span></span><mark class="hl-xffee00"><span class="tc-x1a2b3c">c</span></mark>'));
        for (const part of ["<w:b/>", "<w:i/>", '<w:u w:val="single"/>', "<w:strike/>", '<w:sz w:val="42"/>', 'w:ascii="Georgia"', '<w:color w:val="1a2b3c"/>', 'w:fill="ffee00"']) {
            expect(x).toContain(part);
        }
    });

    it("keeps headings, lists, code and Urdu text direction; each numbered list starts again", async () => {
        const x = await xml(note("T", "<h3>Head</h3><ul><li>dot<ul><li>deep</li></ul></li></ul><ol><li>x</li></ol><ol><li>y</li></ol><pre>a\nb</pre><hr><div>اردو</div>"));
        expect(lines(x)).toEqual(["T", "Head", "dot", "deep", "x", "y", "a|b", "", "اردو"]);
        expect(x).toContain('<w:pStyle w:val="Heading2"/>');
        expect(x).toContain('<w:ilvl w:val="1"/>');
        expect(new Set([...x.matchAll(/<w:numId w:val="(\d+)"\/>/g)].map((m) => m[1])).size).toBe(3);
        expect(x).toContain("<w:bidi/>");
    });
});

describe("text export", () => {
    it("has the words only, with list marks, and a line between notes", () => {
        expect(notes_text([note("A", '<b>x</b> &amp; y<ol><li>one</li><li>two</li></ol><ul><li>dot</li></ul>'), note("", "plain <b")]))
            .toBe("A\n\nx & y\n1. one\n2. two\n- dot\n\n----------------------------------------\n\nUntitled\n\nplain <b\n");
    });
});
