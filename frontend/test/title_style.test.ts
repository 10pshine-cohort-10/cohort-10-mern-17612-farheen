import {expect} from "chai";
import {readFileSync} from "node:fs";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {Note} from "../src/api";
import NoteList from "../src/component/NoteList.tsx";
import {title_class, with_title_styles} from "../src/note_title_style.ts";

const note = (id: string, over: Partial<Note> = {}): Note =>
    ({id, title: id, content: "", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", ...over});

describe("title style", () => {
    it("is italic by default, normal when turned off, underline only when on", () => {
        expect(title_class({})).to.equal("title-italic");
        expect(title_class({title_italic: true})).to.equal("title-italic");
        expect(title_class({title_italic: false})).to.equal("title-normal");
        expect(title_class({title_underline: true})).to.equal("title-italic title-underline");
        expect(title_class({title_italic: false, title_underline: true})).to.equal("title-normal title-underline");
    });

    it("adds the saved styles to the list, leaving unknown ids alone", () => {
        const list = with_title_styles([note("a"), note("b")], [{id: "b", italic: false, underline: true}, {id: "zzz", italic: true, underline: true}]);
        expect(list[0].title_italic).to.equal(undefined);
        expect(list[1]).to.include({title_italic: false, title_underline: true});
    });

    it("puts the style on each card title", () => {
        const html = renderToStaticMarkup(createElement(NoteList, {
            notes: [note("a"), note("b", {title_italic: false, title_underline: true})], onOpen: () => {},
        }));
        expect(html).to.include('<h2 class="card-title title-italic">');
        expect(html).to.include('<h2 class="card-title title-normal title-underline">');
    });

    it("card titles have no underline of their own", () => {
        const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8").replace(/\r\n/g, "\n");
        expect(css).to.match(/\.card-title\.link \{\n {2}text-decoration: none;/);
    });

    it("has no Show more button any more", () => {
        const html = renderToStaticMarkup(createElement(NoteList, {notes: [note("a", {content: "a".repeat(400)})], onOpen: () => {}}));
        expect(html).not.to.include("Show more");
        expect(html).to.include(`${"a".repeat(160)}...`);
    });
});
