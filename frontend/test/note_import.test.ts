/** @jest-environment jsdom */
import {Packer} from "docx";
import {strToU8, zipSync} from "fflate";
import type {Note} from "../src/api";
import {read_docx} from "../src/docx_read.ts";
import {notes_document} from "../src/note_docx.ts";
import {export_parts, notes_text, read_export, read_notes_file, read_text} from "../src/note_file.ts";
import {to_plain} from "../src/rich_text.ts";

const note = (title: string, content: string): Note => ({id: "n", title, content, createdAt: "", updatedAt: ""});
const file = (name: string, bytes: Uint8Array | string, size?: number) => {
    const b = new Uint8Array(typeof bytes === "string" ? new TextEncoder().encode(bytes) : bytes);
    return {name, size: size ?? b.length, arrayBuffer: async () => b.buffer} as File;
};
// a file as Word itself writes it: only the body's XML differs
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const word = (body: string) => zipSync({
    "word/document.xml": strToU8(`<?xml version="1.0"?><w:document ${W}><w:body>${body}<w:sectPr/></w:body></w:document>`),
    "word/styles.xml": strToU8(`<w:styles ${W}><w:style w:styleId="Titel"><w:name w:val="Title"/></w:style><w:style w:styleId="b2"><w:name w:val="heading 2"/></w:style></w:styles>`),
    "word/numbering.xml": strToU8(`<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/></w:lvl><w:lvl w:ilvl="1"><w:numFmt w:val="decimal"/></w:lvl></w:abstractNum><w:num w:numId="5"><w:abstractNumId w:val="0"/></w:num></w:numbering>`),
});
const p = (text: string, props = "", run = "") => `<w:p>${props && `<w:pPr>${props}</w:pPr>`}<w:r>${run && `<w:rPr>${run}</w:rPr>`}<w:t>${text}</w:t></w:r></w:p>`;
const item = (level: number) => `<w:numPr><w:ilvl w:val="${level}"/><w:numId w:val="5"/></w:numPr>`;

describe("big JSON backups", () => {
    it("are split into files that can each be imported again", async () => {
        const many = Array.from({length: 2500}, (_, i) => note(`Note ${i}`, "x"));
        const parts = export_parts(many);
        expect(parts.map((t) => (read_export(t) as {notes: unknown[]}).notes.length)).toEqual([1000, 1000, 500]);
        const big = Array.from({length: 30}, (_, i) => note(`Big ${i}`, "é".repeat(20000)));
        const by_size = export_parts(big, 200_000); // a smaller limit, to keep the test fast
        expect(by_size.length).toBeGreaterThan(1);
        for (const t of by_size) expect(new TextEncoder().encode(t).length).toBeLessThan(200_000 + 1000);
        expect(by_size.flatMap((t) => (read_export(t) as {notes: {title: string}[]}).notes.map((n) => n.title))).toEqual(big.map((n) => n.title));
        expect((await read_notes_file(file("backup.json", by_size[0])))).toHaveProperty("notes");
        expect(export_parts([note("One", "x")])).toHaveLength(1);
    });
});

describe("text files", () => {
    it("takes the heading as the title, otherwise the file's name", () => {
        expect(read_text("Trip\n\nday 1\nday 2\n", "f")).toEqual([{title: "Trip", content: "day 1<br>day 2"}]);
        expect(read_text("\n# Trip\nday 1", "f")).toEqual([{title: "Trip", content: "day 1"}]);
        expect(read_text("I went out, then I came back.\nIt rained.", "My trip")).toEqual([{title: "My trip", content: "I went out, then I came back.<br>It rained."}]);
        expect(read_text("only line", "My trip")).toEqual([{title: "My trip", content: "only line"}]);
        expect(read_text("only line", "2026")).toEqual([{title: "Imported note", content: "only line"}]);
    });

    it("brings back every note of our own text export", () => {
        const back = read_text(notes_text([note("A", "one<div>two</div>"), note("B", "x &amp; y")]), "f");
        expect(back.map((n) => [n.title, to_plain(n.content)])).toEqual([["A", "one\ntwo"], ["B", "x & y"]]);
    });

    it("reads each way Notepad can save", async () => {
        const utf16 = new Uint8Array([0xff, 0xfe, ...[..."اردو"].flatMap((c) => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8])]);
        expect(await read_notes_file(file("Note.txt", utf16))).toEqual({notes: [{title: "Note", content: "اردو"}]});
        expect(await read_notes_file(file("Note.TXT", new Uint8Array([99, 97, 102, 0xe9])))).toEqual({notes: [{title: "Note", content: "café"}]});
        expect(await read_notes_file(file("Note.txt", "\uFEFFcafé"))).toEqual({notes: [{title: "Note", content: "café"}]});
    });
});

describe("Word files", () => {
    it("brings back our own Word export, formatting included", async () => {
        const rich = '<div>a <b>b</b> <mark class="hl-xffee00" style="--hl:#ffee00"><span class="tc-x1a2b3c" style="--tc:#1a2b3c">c</span></mark></div>'
            + '<ul><li>one<ul><li>deep</li></ul></li><li>two</li></ul><ol><li>first</li></ol><h3>Head</h3><blockquote>said</blockquote><pre>x<br>y</pre><hr>'
            + '<div><span class="fs-24"><span class="ff-georgia">big</span></span></div>';
        const bytes = new Uint8Array(await Packer.toBuffer(notes_document([note("Plan", rich), note("Second", "plain")])));
        expect(read_docx(bytes, "f")).toEqual([{title: "Plan", content: rich}, {title: "Second", content: "<div>plain</div>"}]);
    });

    it("reads a file made in Word: title, headings, lists, links, changes and tables", () => {
        const bytes = word(p("My trip", '<w:pStyle w:val="Titel"/>') + p("Day 1", '<w:pStyle w:val="b2"/>') + p("a &lt; b", "", '<w:b w:val="0"/><w:i/><w:highlight w:val="yellow"/>')
            + p("dot", item(0)) + p("num", item(1)) + p("dot2", item(0)) + "<w:p/>"
            + '<w:p><w:hyperlink><w:r><w:t>link</w:t></w:r></w:hyperlink><w:del><w:r><w:t>gone</w:t></w:r></w:del><w:ins><w:r><w:t> new</w:t></w:r></w:ins></w:p>'
            + `<w:tbl><w:tr><w:tc>${p("x")}</w:tc><w:tc>${p("y")}</w:tc></w:tr></w:tbl>`);
        expect(read_docx(bytes, "f")).toEqual([{title: "My trip", content: '<h3>Day 1</h3><div><mark class="hl-yellow"><i>a &lt; b</i></mark></div>'
            + "<ul><li>dot<ol><li>num</li></ol></li><li>dot2</li></ul><div><br></div><div>link new</div><div>x | y</div>"}]);
    });

    it("finds the heading: any level, further down, or made by hand", () => {
        const read = (body: string) => read_docx(word(body), "file name")[0];
        const h2 = '<w:pStyle w:val="b2"/>';
        expect(read("<w:p/>" + p("Plan", h2) + p("text"))).toMatchObject({title: "Plan"});
        expect(read(p("intro") + p("Plan", h2) + p("text"))).toEqual({title: "Plan", content: "<div>intro</div><h3>Plan</h3><div>text</div>"});
        expect(read(p("My plan", "", "<w:b/>") + p("text"))).toEqual({title: "My plan", content: "<div>text</div>"});
        expect(read(p("My plan", "", '<w:sz w:val="32"/>') + p("text"))).toEqual({title: "My plan", content: "<div>text</div>"});
        expect(read(p("just text") + p("more"))).toEqual({title: "file name", content: "<div>just text</div><div>more</div>"});
        expect(read(p("Only a title", h2))).toEqual({title: "Only a title", content: "Only a title"});
    });

    it("uses the file's name when there is no title, and never lets HTML in", async () => {
        const res = await read_notes_file(file("Meeting.docx", word(p("&lt;img src=x onerror=alert(1)&gt;"))));
        expect(res).toEqual({notes: [{title: "Meeting", content: "<div>&lt;img src=x onerror=alert(1)&gt;</div>"}]});
    });
});

it("refuses files it cannot read, with a clear reason", async () => {
    const problem = async (f: File) => { const r = await read_notes_file(f); return "problem" in r ? r.problem : "accepted"; };
    expect(await problem(file("a.pdf", "x"))).toMatch(/^Only Word/);
    expect(await problem(file("noending", "x"))).toMatch(/^Only Word/);
    expect(await problem(file("a.doc", "x"))).toMatch(/save it as \.docx/);
    expect(await problem(file("a.docx", "not a zip"))).toMatch(/could not be read/);
    expect(await problem(file("a.docx", zipSync({"other.xml": strToU8("<a/>")})))).toMatch(/could not be read/);
    for (const empty of [file("a.txt", ""), file("a.txt", " \n "), file("a.docx", ""), file("a.docx", word("<w:p/>")), file("a.docx", word("")), file("a.json", "")]) {
        expect(await problem(empty)).toBe("This file is empty");
    }
    expect(await problem(file("a.txt", "\u0000\u0001"))).toBe("This is not a text file");
    expect(await problem(file("a.txt", "x", 11 * 1024 * 1024))).toBe("This file is too large (10 MB max)");
});
