import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {Note} from "../src/api";
import NoteList from "../src/component/NoteList.tsx";
import {empty_text, search_notes} from "../src/search_notes.ts";
import {sort_notes} from "../src/note_time.ts";
import {order_notes} from "../src/note_flags.ts";

const note = (id: string, title: string, content: string, created: string, updated = created): Note =>
    ({id, title, content, createdAt: created, updatedAt: updated});

const notes = [
    note("a", "Groceries", "milk and eggs", "2026-12-01T10:00:00.000Z", "2026-12-05T10:00:00.000Z"),
    note("b", "Work plan", "milk the budget", "2026-12-03T10:00:00.000Z"),
    note("c", "Apple pie", "recipe", "2026-12-02T10:00:00.000Z"),
];
const ids = (list: Note[]) => list.map((n) => n.id);
// the same steps the dashboard runs: search, then the chosen sort, then the Important filter
const run = (query: string, sort: Parameters<typeof sort_notes>[1], important = false) =>
    ids(order_notes(sort_notes(search_notes(notes, query, "newest"), sort), important));

describe("search", () => {
    it("matches the title or the text", () => {
        expect(run("groceries", "created-asc")).to.deep.equal(["a"]);
        expect(run("recipe", "created-asc")).to.deep.equal(["c"]);
        expect(run("plan", "created-asc")).to.deep.equal(["b"]);
        expect(run("pl", "created-asc")).to.deep.equal(["c", "b"]);
    });

    it("ignores upper and lower case in the query and the note", () => {
        expect(run("MILK", "created-asc")).to.deep.equal(["a", "b"]);
        expect(run("aPpLe", "created-asc")).to.deep.equal(["c"]);
    });

    it("finds nothing for a missing word and shows the no-match message", () => {
        expect(run("pizza", "created-asc")).to.deep.equal([]);
        expect(empty_text("pizza", false)).to.equal("No notes match your search.");
        const html = renderToStaticMarkup(createElement(NoteList, {notes: [], onOpen: () => {}, emptyText: empty_text("pizza", false)}));
        expect(html).to.include("No notes match your search.");
        expect(html).not.to.include("Nothing here yet");
    });

    it("clearing the search shows every note and the normal empty text again", () => {
        expect(run("", "created-asc")).to.have.length(3);
        expect(run("   ", "created-asc")).to.have.length(3);
        expect(empty_text("", false)).to.equal(undefined);
        expect(empty_text("  ", true)).to.equal("No important notes yet. Star a note to see it here.");
    });

    it("works together with every sort", () => {
        expect(run("milk", "created-desc")).to.deep.equal(["b", "a"]);
        expect(run("milk", "created-asc")).to.deep.equal(["a", "b"]);
        expect(run("milk", "updated-desc")).to.deep.equal(["a", "b"]);
        expect(run("milk", "title-asc")).to.deep.equal(["a", "b"]);
    });

    it("works together with the Important filter", () => {
        const starred = notes.map((n) => (n.id === "b" ? {...n, important: true} : n));
        expect(ids(order_notes(sort_notes(search_notes(starred, "milk", "newest"), "created-asc"), true))).to.deep.equal(["b"]);
    });
});
