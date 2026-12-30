import {expect} from "chai";
import type {Note} from "../src/api";
import {search_notes} from "../src/search_notes";

const note = (id: string, title: string, content: string, updatedAt: string): Note => ({
    id, title, content, createdAt: updatedAt, updatedAt,
});

const notes = [
    note("n1", "Groceries", "Milk and eggs", "2026-01-01T00:00:00.000Z"),
    note("n2", "Work", "Prepare the report", "2026-03-01T00:00:00.000Z"),
    note("n3", "Weekend", "Visit family", "2026-02-01T00:00:00.000Z"),
];

describe("search notes", () => {
    it("matches title and content without case sensitivity", () => {
        expect(search_notes(notes, "GROCERIES", "newest").map((item) => item.id)).to.deep.equal(["n1"]);
        expect(search_notes(notes, "REPORT", "newest").map((item) => item.id)).to.deep.equal(["n2"]);
    });

    it("returns an empty result when nothing matches", () => {
        expect(search_notes(notes, "not present", "newest")).to.deep.equal([]);
    });

    it("sorts newest first or oldest first", () => {
        expect(search_notes(notes, "", "newest").map((item) => item.id)).to.deep.equal(["n2", "n3", "n1"]);
        expect(search_notes(notes, "", "oldest").map((item) => item.id)).to.deep.equal(["n1", "n3", "n2"]);
    });

    it("returns all notes again when the search is cleared", () => {
        expect(search_notes(notes, "family", "newest").map((item) => item.id)).to.deep.equal(["n3"]);
        expect(search_notes(notes, "", "newest").map((item) => item.id)).to.deep.equal(["n2", "n3", "n1"]);
    });
});
