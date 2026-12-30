import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {Note} from "../src/api";
import FlagButtons from "../src/component/FlagButtons.tsx";
import NoteList from "../src/component/NoteList.tsx";
import DashboardNavbar from "../src/component/DashboardNavbar.tsx";
import {all_labels, label_filter, label_problem, toggle_label, with_labels} from "../src/note_labels.ts";

const note = (id: string, over: Partial<Note> = {}): Note =>
    ({id, title: id, content: "", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", ...over});

describe("labels: helpers", () => {
    it("adds labels from the server, leaving unknown ids alone", () => {
        const list = with_labels([note("a"), note("b")], [{id: "b", labels: ["Work"]}, {id: "zzz", labels: ["x"]}]);
        expect(list[0].labels).to.equal(undefined);
        expect(list[1].labels).to.deep.equal(["Work"]);
    });

    it("lists every label once, A to Z, ignoring case", () => {
        expect(all_labels([note("a", {labels: ["work", "Home"]}), note("b", {labels: ["Work", "Ideas"]}), note("c")]))
            .to.deep.equal(["Home", "Ideas", "work"]);
        expect(all_labels([])).to.deep.equal([]);
    });

    it("filters by label, ignoring case; empty means no filter", () => {
        const list = [note("a", {labels: ["Work"]}), note("b", {labels: ["Home"]}), note("c")];
        expect(label_filter(list, "work").map((n) => n.id)).to.deep.equal(["a"]);
        expect(label_filter(list, "")).to.have.length(3);
        expect(label_filter(list, "Nope")).to.deep.equal([]);
    });

    it("toggles a label on and off", () => {
        expect(toggle_label(["Work"], "Home")).to.deep.equal(["Work", "Home"]);
        expect(toggle_label(["Work", "Home"], "work")).to.deep.equal(["Home"]);
    });

    it("checks a new label: empty, too long, duplicate, too many", () => {
        expect(label_problem("  ", [])).to.equal("Type a label name");
        expect(label_problem("a".repeat(30), [])).to.equal("");
        expect(label_problem("a".repeat(31), [])).to.equal("A label can have at most 30 characters");
        for (const bad of ["Work 2", "#work", "a-b", "<script>alert(1)</script>"]) {
            expect(label_problem(bad, []), bad).to.equal("Use only letters and spaces in a label");
        }
        expect(label_problem("اردو", [])).to.equal("");
        expect(label_problem("WORK", ["work"])).to.equal("This note already has that label");
        expect(label_problem("new", Array.from({length: 10}, (_, i) => `l${i}`))).to.equal("A note can have at most 10 labels");
    });
});

describe("labels: on screen", () => {
    it("has a Labels button next to the star, closed at first", () => {
        const html = renderToStaticMarkup(createElement(FlagButtons, {note: note("Groceries"), onFlag: () => {}, onLabels: () => {}}));
        expect(html).to.include('aria-label="Labels: Groceries" title="Labels" aria-expanded="false" aria-haspopup="true"');
        expect(html).not.to.include("label-pop");
    });

    it("shows the note's labels as chips on the card", () => {
        const html = renderToStaticMarkup(createElement(NoteList, {notes: [note("a", {labels: ["Work", "Ideas"]}), note("b")], onOpen: () => {}}));
        expect(html).to.include('<ul class="label-chips" aria-label="Labels of a"><li>Work</li><li>Ideas</li></ul>');
        expect(html.match(/label-chips/g)).to.have.length(1);
    });

    it("has a label filter in the navbar with All labels first", () => {
        const html = renderToStaticMarkup(createElement(DashboardNavbar, {
            searchQuery: "", onSearchChange: () => {}, labels: ["Home", "Work"], label: "Work", onLabel: () => {},
        }));
        expect(html).to.include('aria-label="Filter by label"');
        expect(html).to.match(/<option value="">All labels<\/option><option value="Home">Home<\/option><option value="Work" selected="">Work<\/option>/);
    });

    it("escapes HTML in a label", () => {
        const html = renderToStaticMarkup(createElement(NoteList, {notes: [note("a", {labels: ["<img src=x>"]})], onOpen: () => {}}));
        expect(html).not.to.include("<img");
    });
});
