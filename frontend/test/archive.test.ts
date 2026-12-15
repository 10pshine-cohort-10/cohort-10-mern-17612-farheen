import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {Note} from "../src/api";
import FlagButtons from "../src/component/FlagButtons.tsx";
import NoteList from "../src/component/NoteList.tsx";
import {archive_filter, with_archived} from "../src/note_archive.ts";

const note = (id: string, over: Partial<Note> = {}): Note =>
    ({id, title: id, content: "", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", ...over});

describe("archive", () => {
    it("adds the archived flag from the server, leaving unknown ids alone", () => {
        const list = with_archived([note("a"), note("b")], [{id: "b", archived: true}, {id: "zzz", archived: true}]);
        expect(list[0].archived).to.equal(undefined);
        expect(list[1].archived).to.equal(true);
    });

    it("hides archived notes from the normal list and shows only them in Archive", () => {
        const list = [note("a"), note("b", {archived: true}), note("c", {archived: false})];
        expect(archive_filter(list, false).map((n) => n.id)).to.deep.equal(["a", "c"]);
        expect(archive_filter(list, true).map((n) => n.id)).to.deep.equal(["b"]);
        expect(archive_filter([], true)).to.deep.equal([]);
    });

    it("has an Archive button next to the star, pressed when archived", () => {
        const off = renderToStaticMarkup(createElement(FlagButtons, {note: note("Groceries"), onFlag: () => {}, onArchive: () => {}}));
        expect(off).to.include('aria-pressed="false" aria-label="Archive: Groceries" title="Archive"');
        const on = renderToStaticMarkup(createElement(FlagButtons, {note: note("Groceries", {archived: true}), onFlag: () => {}, onArchive: () => {}}));
        expect(on).to.include('aria-pressed="true" aria-label="Archive: Groceries" title="Unarchive"');
    });

    it("shows the Archive button on every card when the list can archive", () => {
        const html = renderToStaticMarkup(createElement(NoteList, {notes: [note("a"), note("b")], onOpen: () => {}, onFlag: () => {}, onArchive: () => {}}));
        expect(html.match(/aria-label="Archive: /g)).to.have.length(2);
    });

    it("has no Archive button without a handler", () => {
        expect(renderToStaticMarkup(createElement(FlagButtons, {note: note("a"), onFlag: () => {}}))).not.to.include("Archive:");
    });
});
