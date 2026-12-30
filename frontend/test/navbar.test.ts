import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {Note} from "../src/api";
import DashboardNavbar, {navbar_is_compact, note_count_label} from "../src/component/DashboardNavbar.tsx";
import {search_notes} from "../src/search_notes";

const render = (searchQuery = "") => renderToStaticMarkup(createElement(DashboardNavbar, {
    userName: "Farheen",
    searchQuery,
    onSearchChange: () => {},
    onNavigate: () => {},
    onLogout: () => {},
}));

describe("dashboard navbar", () => {
    it("shows a singular and plural note count", () => {
        expect(note_count_label(1)).to.equal("1 note");
        expect(note_count_label(5)).to.equal("5 notes");
    });

    it("renders a working logout action and real dashboard destinations", () => {
        const html = render();
        expect(html).to.include(">Farheen</span>");
        expect(html).to.include('<button class="btn" type="button">Log out</button>');
        expect(html).to.include('href="#notes"');
        expect(html).to.include('href="#new-note"');
    });

    it("places the username beside the logout button", () => {
        expect(render()).to.include('<div class="topbar-user"><span class="who" title="Farheen">Farheen</span><button');
    });

    it("compacts after scrolling beyond 80px", () => {
        expect(navbar_is_compact(80, false, false)).to.equal(false);
        expect(navbar_is_compact(81, false, false)).to.equal(true);
    });

    it("expands while hovered or focused", () => {
        expect(navbar_is_compact(81, true, false)).to.equal(false);
        expect(navbar_is_compact(81, false, true)).to.equal(false);
    });

    it("expands while scrolling up", () => {
        expect(navbar_is_compact(120, false, false, true)).to.equal(false);
    });

    it("renders a navbar search input and clear button", () => {
        const html = render("groceries");
        expect(html).to.include('aria-label="Search notes"');
        expect(html).to.include('value="groceries"');
        expect(html).to.include('aria-label="Clear search"');
    });

    it("filters notes by title and content without case sensitivity", () => {
        const notes: Note[] = [
            {id: "1", title: "Groceries", content: "Milk", createdAt: "2026-01-01", updatedAt: "2026-01-01"},
            {id: "2", title: "Work", content: "Prepare report", createdAt: "2026-02-01", updatedAt: "2026-02-01"},
        ];
        expect(search_notes(notes, "GROCERIES", "newest").map((note) => note.id)).to.deep.equal(["1"]);
        expect(search_notes(notes, "REPORT", "newest").map((note) => note.id)).to.deep.equal(["2"]);
    });
});
