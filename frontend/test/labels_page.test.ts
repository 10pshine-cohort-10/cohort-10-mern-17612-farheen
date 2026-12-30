/** @jest-environment jsdom */
import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {act, fireEvent, render, screen} from "@testing-library/react";
import type {Note} from "../src/api";
import LabelsPage from "../src/component/LabelsPage.tsx";
import Sidebar from "../src/component/Sidebar.tsx";
import DashboardNavbar from "../src/component/DashboardNavbar.tsx";
import {label_counts, merge_labels, page_label_problem, rename_in} from "../src/note_labels.ts";

const note = (id: string, labels: string[]): Note =>
    ({id, title: id, content: "x", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", labels});

describe("labels page: helpers", () => {
    it("lists the page's labels and the ones on notes, once each, A to Z", () => {
        expect(merge_labels(["Travel", "work"], [note("a", ["Work", "Home"])])).to.deep.equal(["Home", "Travel", "work"]);
        expect(merge_labels([], [])).to.deep.equal([]);
    });

    it("counts notes per label, ignoring case", () => {
        const count = label_counts([note("a", ["Work"]), note("b", ["work", "Home"]), note("c", [])]);
        expect(count("WORK")).to.equal(2);
        expect(count("Home")).to.equal(1);
        expect(count("Nope")).to.equal(0);
    });

    it("renames or removes a label on a note without duplicates", () => {
        expect(rename_in(["Work", "Home"], "work", "Job")).to.deep.equal(["Job", "Home"]);
        expect(rename_in(["Work", "Job"], "Work", "job")).to.deep.equal(["job"]);
        expect(rename_in(["Work", "Home"], "Work", "")).to.deep.equal(["Home"]);
    });

    it("checks a new or renamed label: empty, too long, already there", () => {
        expect(page_label_problem(" ", [])).to.equal("Type a label name");
        expect(page_label_problem("a".repeat(31), [])).to.equal("A label can have at most 30 characters");
        expect(page_label_problem("WORK", ["Work"])).to.equal("That label already exists");
        expect(page_label_problem("work", ["Work"], "Work")).to.equal("");
        expect(page_label_problem("Travel", ["Work"])).to.equal("");
        expect(page_label_problem("<b>x</b>", [])).to.equal("Use only letters and spaces in a label");
        expect(page_label_problem("2025", ["2025"], "2025")).to.equal("");
        expect(page_label_problem("2026", ["2025"], "2025")).to.equal("Use only letters and spaces in a label");
    });
});

describe("labels page: on screen", () => {
    const render = (labels: string[]) => renderToStaticMarkup(createElement(LabelsPage, {
        labels, count: (l: string) => (l === "Work" ? 3 : 1), onCreate: () => {}, onRename: () => {}, onDelete: () => {}, onBack: () => {},
    }));

    it("shows each label with its note count, Rename and Delete", () => {
        const html = render(["Home", "Work"]);
        expect(html).to.include('<h1 class="display" id="labels-title">Edit labels</h1>');
        expect(html).to.include('aria-label="New label name"');
        expect(html).to.include('<span class="label-name">Work</span><span class="meta">3 notes</span>');
        expect(html).to.include('<span class="label-name">Home</span><span class="meta">1 note</span>');
        expect(html).to.include('aria-label="Rename Work"');
        expect(html).to.include('aria-label="Delete Work"');
    });

    it("says when there are no labels", () => {
        expect(render([])).to.include("No labels yet.");
    });

    it("has an Edit labels item in the sidebar", () => {
        const html = renderToStaticMarkup(createElement(Sidebar, {active: "labels", onSelect: () => {}, sort: "updated-desc", onSort: () => {}}));
        expect(html).to.match(/aria-current="page" title="Create, rename and delete labels" aria-label="Edit labels"/);
    });

    it("explains Timeline on hover", () => {
        const html = renderToStaticMarkup(createElement(Sidebar, {active: "all", onSelect: () => {}, sort: "updated-desc", onSort: () => {}}));
        expect(html).to.include('title="Timeline: your notes grouped by day, Today and Yesterday first, then older dates"');
        expect(html).to.include('aria-description="Timeline: your notes grouped by day');
    });

    it("the logo goes to all notes", () => {
        const html = renderToStaticMarkup(createElement(DashboardNavbar, {searchQuery: "", onSearchChange: () => {}, onHome: () => {}}));
        expect(html).to.include('href="#notes" aria-label="Quick Notes, go to all notes"');
    });
});

describe("labels page: typing while a label is saved", () => {
    it("keeps a name typed after the one being saved", async () => {
        let done = (_ok: boolean) => {};
        const saving = new Promise<boolean>((ok) => { done = ok; });
        render(createElement(LabelsPage, {labels: [], count: () => 0, onCreate: () => saving, onRename: () => {}, onDelete: () => {}, onBack: () => {}}));
        const input = screen.getByLabelText("New label name") as HTMLInputElement;
        fireEvent.change(input, {target: {value: "Work"}});
        fireEvent.submit(input.form as HTMLFormElement);
        fireEvent.change(input, {target: {value: "Home"}});
        await act(async () => { done(true); await saving; });
        expect(input.value).to.equal("Home");
    });
});
