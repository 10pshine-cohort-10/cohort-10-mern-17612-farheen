import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {Note} from "../src/api";
import FlagButtons from "../src/component/FlagButtons.tsx";
import NoteList from "../src/component/NoteList.tsx";
import {note_details} from "../src/note_stats.ts";
import {time_label} from "../src/note_time.ts";

const note = (over: Partial<Note> = {}): Note => ({
    id: "n1", title: "Groceries", content: "milk and eggs",
    createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-02T10:00:00.000Z", ...over,
});
const rows = (n: Note) => Object.fromEntries(note_details(n));

describe("note details", () => {
    it("shows dates, counts, labels, color and status", () => {
        const n = note({labels: ["Home", "Weekly"], color: "mint", important: true});
        expect(rows(n)).to.deep.equal({
            Created: time_label(n.createdAt), Updated: time_label(n.updatedAt), Words: "3", Characters: "13",
            Labels: "Home, Weekly", Color: "Mint", Status: "Starred",
        });
    });

    it("handles an empty note and the defaults", () => {
        expect(rows(note({content: ""}))).to.include({Words: "0", Characters: "0", Labels: "None", Color: "Default", Status: "Active"});
    });

    it("counts formatted text by its words, not its tags", () => {
        expect(rows(note({content: "<b>two</b> <span class=\"tc-red\">words</span>"}))).to.include({Words: "2", Characters: "9"});
    });

    it("shows starred and archived together", () => {
        expect(rows(note({important: true, archived: true})).Status).to.equal("Starred, Archived");
    });

    it("has a Details button tied to its popup on every card", () => {
        const html = renderToStaticMarkup(createElement(NoteList, {notes: [note(), note({id: "n2", title: "Work"})], onOpen: () => {}, onFlag: () => {}}));
        expect(html.match(/aria-label="Details: /g)).to.have.length(2);
        expect(html).to.include('aria-label="Details: Groceries" aria-describedby="details-n1"');
        expect(html).to.include('role="tooltip" id="details-n1"');
        expect(html).to.include("<dt>Words</dt><dd>3</dd>");
    });

    it("has no Details button unless asked for", () => {
        expect(renderToStaticMarkup(createElement(FlagButtons, {note: note(), onFlag: () => {}}))).not.to.include("Details:");
    });
});
