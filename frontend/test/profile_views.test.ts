import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {Note} from "../src/api";
import Profile from "../src/component/Profile.tsx";
import NoteTable from "../src/component/NoteTable.tsx";
import DashboardNavbar from "../src/component/DashboardNavbar.tsx";
import {initials, note_stats} from "../src/note_stats.ts";
import {time_label} from "../src/note_time.ts";

const note = (id: string, over: Partial<Note> = {}): Note => ({
    id, title: id, content: "", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", ...over,
});
const noop = () => {};

describe("profile page", () => {
    it("counts notes, starred, formatted and the last update", () => {
        const stats = note_stats([
            note("a", {important: true, updatedAt: "2026-12-03T10:00:00.000Z"}),
            note("b", {content: "<b>bold</b>"}),
            note("c", {content: "plain"}),
        ]);
        expect(stats).to.deep.equal({total: 3, starred: 1, formatted: 1, lastUpdated: "2026-12-03T10:00:00.000Z"});
        expect(note_stats([])).to.deep.equal({total: 0, starred: 0, formatted: 0, lastUpdated: null});
    });

    it("makes initials from the name", () => {
        expect(initials("Ali Khan")).to.equal("AK");
        expect(initials("  farheen ")).to.equal("F");
        expect(initials("Ana Maria Lopez")).to.equal("AM");
        expect(initials("")).to.equal("?");
    });

    it("shows the name, email and numbers", () => {
        const html = renderToStaticMarkup(createElement(Profile, {
            user: {name: "Ali Khan", email: "ali@example.com"}, notes: [note("a", {important: true})], onBack: noop, onLogout: noop,
        }));
        expect(html).to.include('<h1 class="display" id="profile-title">Ali Khan</h1>');
        expect(html).to.include("ali@example.com");
        expect(html).to.include("<dt>Notes</dt><dd>1</dd>");
        expect(html).to.include("<dt>Starred</dt><dd>1</dd>");
        expect(html).to.include(">Log out</button>");
    });

    it("says there are no notes yet", () => {
        const html = renderToStaticMarkup(createElement(Profile, {user: {name: "A", email: "a@b.co"}, notes: [], onBack: noop, onLogout: noop}));
        expect(html).to.include("No notes yet");
    });

    it("has a Profile link in the navbar", () => {
        const html = renderToStaticMarkup(createElement(DashboardNavbar, {
            userName: "Ali", searchQuery: "", onSearchChange: noop, onNavigate: noop, onLogout: noop,
        }));
        expect(html).to.include('<a class="nav-link" href="#profile">Profile</a>');
    });
});

describe("table view", () => {
    const render = (notes: Note[], deleting = "") => renderToStaticMarkup(createElement(NoteTable, {
        notes, deleting, onOpen: noop, onEdit: noop, onDelete: noop, onFlag: noop,
    }));

    it("shows one row per note in the given order, with column headers", () => {
        const html = render([note("b"), note("a")]);
        expect(html.match(/<tr>/g)).to.have.length(3);
        expect(html.indexOf(">b</button>")).to.be.lessThan(html.indexOf(">a</button>"));
        for (const h of ["Title", "Created", "Updated"]) expect(html).to.include(`<th scope="col">${h}</th>`);
    });

    it("has the star, the times, Edit and Remove for each row", () => {
        const n = note("Groceries", {important: true, updatedAt: "2026-12-02T10:00:00.000Z"});
        const html = render([n]);
        expect(html).to.include('aria-pressed="true" aria-label="Important: Groceries"');
        expect(html).to.include(`<time class="meta" dateTime="${n.createdAt}">${time_label(n.createdAt)}</time>`);
        expect(html).to.include(`<time class="meta" dateTime="${n.updatedAt}">${time_label(n.updatedAt)}</time>`);
        expect(html).to.include('aria-label="Edit Groceries"');
        expect(html).to.include('aria-label="Remove Groceries"');
    });

    it("shows Untitled and escapes HTML in titles", () => {
        const html = render([note("x", {title: ""}), note("y", {title: "<img src=x>"})]);
        expect(html).to.include(">Untitled</button>");
        expect(html).not.to.include("<img");
    });

    it("blocks other removes while one is running", () => {
        const html = render([note("a"), note("b")], "a");
        expect(html).to.include("Removing...");
        expect(html.match(/>Remove</g)).to.have.length(1);
        expect(html.match(/disabled="" aria-label="Remove/g)).to.have.length(2);
        expect(render([note("a"), note("b")])).not.to.include("disabled");
    });
});
