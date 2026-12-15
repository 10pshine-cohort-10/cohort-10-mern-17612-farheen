import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {Note} from "../src/api";
import NoteList from "../src/component/NoteList.tsx";
import {day_label, group_by_day, sort_notes, sort_options, time_label} from "../src/note_time.ts";
import {order_notes} from "../src/note_flags.ts";

// local times, so the day tests hold in any time zone
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).toISOString();
const now = new Date(2026, 11, 15, 18);

const note = (id: string, created: string, updated: string, over: Partial<Note> = {}): Note =>
    ({id, title: id, content: "", createdAt: created, updatedAt: updated, ...over});

const notes = [
    note("a", at(2026, 12, 10), at(2026, 12, 15, 9)),
    note("b", at(2026, 12, 14), at(2026, 12, 14)),
    note("c", at(2026, 12, 12), at(2026, 12, 13)),
];
const ids = (list: Note[]) => list.map((n) => n.id);

describe("timeline: sort options", () => {
    it("has the four options in order", () => {
        expect(sort_options.map((o) => o.label)).to.deep.equal(["Newest created", "Oldest created", "Recently updated", "Title A to Z"]);
    });

    it("Newest created puts the newest created first", () => {
        expect(ids(sort_notes(notes, "created-desc"))).to.deep.equal(["b", "c", "a"]);
    });

    it("Oldest created puts the oldest created first", () => {
        expect(ids(sort_notes(notes, "created-asc"))).to.deep.equal(["a", "c", "b"]);
    });

    it("Recently updated puts the last changed first", () => {
        expect(ids(sort_notes(notes, "updated-desc"))).to.deep.equal(["a", "b", "c"]);
    });

    it("Title A to Z sorts by title, ignoring case, numbers in order", () => {
        const titled = [note("n1", at(2026, 12, 1), at(2026, 12, 1), {title: "banana"}), note("n2", at(2026, 12, 2), at(2026, 12, 2), {title: "Apple"}),
            note("n3", at(2026, 12, 3), at(2026, 12, 3), {title: "item 10"}), note("n4", at(2026, 12, 4), at(2026, 12, 4), {title: "item 9"}),
            note("n5", at(2026, 12, 5), at(2026, 12, 5), {title: ""})];
        expect(ids(sort_notes(titled, "title-asc"))).to.deep.equal(["n2", "n1", "n4", "n3", "n5"]);
    });

    it("Title A to Z in the timeline: newest day first, titles A to Z inside a day", () => {
        const list = [note("z", at(2026, 12, 15, 9), at(2026, 12, 15, 9), {title: "Zebra"}), note("a", at(2026, 12, 15, 8), at(2026, 12, 15, 8), {title: "Ant"}),
            note("m", at(2026, 12, 14), at(2026, 12, 14), {title: "Mango"})];
        const groups = group_by_day(sort_notes(list, "title-asc"), "title-asc", now);
        expect(groups.map((g) => [g.label, ids(g.notes)])).to.deep.equal([["Today", ["a", "z"]], ["Yesterday", ["m"]]]);
    });

    it("does not change the list it was given", () => {
        sort_notes(notes, "created-asc");
        expect(ids(notes)).to.deep.equal(["a", "b", "c"]);
    });

    it("keeps the Important only filter in every sort", () => {
        const starred = notes.map((n) => (n.id === "c" ? {...n, important: true} : n));
        for (const o of sort_options) {
            expect(ids(order_notes(sort_notes(starred, o.value), true)), o.label).to.deep.equal(["c"]);
        }
    });
});

describe("timeline: day groups", () => {
    it("labels today, yesterday and older days", () => {
        expect(day_label(at(2026, 12, 15, 1), now)).to.equal("Today");
        expect(day_label(at(2026, 12, 14, 23), now)).to.equal("Yesterday");
        expect(day_label(at(2026, 12, 12), now)).to.equal(new Date(2026, 11, 12, 12).toLocaleDateString(undefined, {dateStyle: "medium"}));
    });

    it("handles yesterday across a month change", () => {
        expect(day_label(at(2026, 11, 30), new Date(2026, 11, 1, 9))).to.equal("Yesterday");
    });

    it("groups by created day for created sorts", () => {
        const groups = group_by_day(sort_notes(notes, "created-desc"), "created-desc", now);
        expect(groups.map((g) => [g.label, ids(g.notes)])).to.deep.equal([
            ["Yesterday", ["b"]],
            [day_label(at(2026, 12, 12), now), ["c"]],
            [day_label(at(2026, 12, 10), now), ["a"]],
        ]);
    });

    it("groups by updated day for Recently updated", () => {
        const two_today = [...notes, note("d", at(2026, 12, 1), at(2026, 12, 15, 8))];
        const groups = group_by_day(sort_notes(two_today, "updated-desc"), "updated-desc", now);
        expect(groups[0]).to.deep.include({label: "Today"});
        expect(ids(groups[0].notes)).to.deep.equal(["a", "d"]);
        expect(groups[1].label).to.equal("Yesterday");
    });
});

describe("timeline: time labels", () => {
    it("shows local date and time", () => {
        const iso = at(2026, 12, 15, 20);
        expect(time_label(iso)).to.equal(new Date(iso).toLocaleString(undefined, {dateStyle: "medium", timeStyle: "short"}));
    });

    it("shows Created and Updated on every card with time tags", () => {
        const n = note("Groceries", "2026-11-25T10:00:00.000Z", "2026-11-26T10:00:00.000Z");
        const html = renderToStaticMarkup(createElement(NoteList, {notes: [n], onOpen: () => {}}));
        expect(html).to.include(`Created <time dateTime="2026-11-25T10:00:00.000Z">${time_label(n.createdAt)}</time>`);
        expect(html).to.include(`Updated <time dateTime="2026-11-26T10:00:00.000Z">${time_label(n.updatedAt)}</time>`);
    });
});
