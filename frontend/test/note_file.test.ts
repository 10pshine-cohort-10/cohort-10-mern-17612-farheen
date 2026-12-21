import {expect} from "chai";
import type {Note} from "../src/api";
import {export_text, import_message, note_file_name, read_export} from "../src/note_file.ts";

const note: Note = {id: "n1", title: "Trip 🎒", content: "<b>pack</b> a &amp; b", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-02T10:00:00.000Z",
    important: true, color: "mint", archived: false, labels: ["اردو"], title_italic: false, title_underline: true};

describe("export and import file", () => {
    it("an exported file reads back with everything but the id", () => {
        const {id: _id, ...rest} = note;
        expect(read_export(export_text([note]))).to.deep.equal({notes: [rest]});
    });

    it("names a single note's file after its title", () => {
        expect(note_file_name("Trip: day 1/2")).to.equal("Trip-day-1-2");
        expect(note_file_name("اردو نوٹ")).to.equal("اردو-نوٹ");
        expect(note_file_name("../../x<>|?*")).to.equal("x");
        expect(note_file_name("")).to.equal("Untitled");
        expect(note_file_name("a".repeat(200))).to.equal(`${"a".repeat(50)}`);
    });

    it("refuses files that are not an export, or have no notes", () => {
        for (const bad of ["", "hello", "null", "[]", "{}", '{"notes":"x"}', "%PDF-1.4"]) {
            expect(read_export(bad), bad).to.deep.equal({problem: "This is not a Quick Notes export file"});
        }
        expect(read_export('{"notes":[]}')).to.deep.equal({problem: "The file has no notes"});
        expect(read_export("x".repeat(10 * 1024 * 1024 + 1))).to.deep.equal({problem: "This file is too large (10 MB max)"});
    });

    it("says what was imported and why notes were skipped", () => {
        expect(import_message({imported: 1, skipped: []})).to.equal("1 note imported.");
        const skipped = [1, 2, 3, 4].map((n) => ({note: n, reason: "Already in your notes"}));
        expect(import_message({imported: 0, skipped: skipped.slice(0, 1)})).to.equal("0 notes imported. 1 note skipped: note 1 (Already in your notes).");
        expect(import_message({imported: 2, skipped})).to.match(/^2 notes imported\. 4 notes skipped: note 1 .*note 3 \(Already in your notes\) and more\.$/);
    });
});
