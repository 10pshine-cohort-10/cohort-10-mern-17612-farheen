import {expect} from "chai";
import {readFileSync} from "node:fs";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {Note} from "../src/api";
import NoteList from "../src/component/NoteList.tsx";
import FlagButtons from "../src/component/FlagButtons.tsx";
import {card_colors, color_class, with_colors} from "../src/note_colors.ts";

const note = (id: string, over: Partial<Note> = {}): Note =>
    ({id, title: id, content: "", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", ...over});

describe("card colors", () => {
    it("lists Default first, then 7 colors, each with a label", () => {
        expect(card_colors.map((c) => c.name)).to.deep.equal(["default", "coral", "peach", "sand", "mint", "sage", "sky", "lavender"]);
        for (const c of card_colors) expect(c.label).to.match(/^[A-Z]/);
    });

    it("uses the same names the backend accepts", () => {
        const model = readFileSync(new URL("../../backend/models/note.ts", import.meta.url), "utf8");
        const backend = /note_colors = \[([^\]]+)\]/.exec(model)?.[1].match(/"([a-z]+)"/g)?.map((s) => s.slice(1, -1));
        expect(backend).to.deep.equal(card_colors.map((c) => c.name));
    });

    it("gives a class only to real colors", () => {
        expect(color_class("mint")).to.equal("colored c-mint");
        expect(color_class("default")).to.equal("");
        expect(color_class(undefined)).to.equal("");
    });

    it("adds the saved colors to the list, leaving unknown ids alone", () => {
        const list = with_colors([note("a"), note("b")], [{id: "b", color: "sky"}, {id: "zzz", color: "coral"}]);
        expect(list[0].color).to.equal(undefined);
        expect(list[1].color).to.equal("sky");
    });

    it("colors a card and keeps dark/light for cards without a color", () => {
        const html = renderToStaticMarkup(createElement(NoteList, {
            notes: [note("a", {color: "lavender"}), note("b"), note("c", {color: "default"})], onOpen: () => {},
        }));
        expect(html.match(/class="card [^"]+"/g)).to.deep.equal(['class="card colored c-lavender"', 'class="card light"', 'class="card dark"']);
    });

    it("shows a palette button next to the star, closed at first", () => {
        const html = renderToStaticMarkup(createElement(FlagButtons, {note: note("Groceries"), onFlag: () => {}, onColor: () => {}}));
        expect(html.indexOf('aria-label="Important: Groceries"')).to.be.lessThan(html.indexOf('aria-label="Color: Groceries"'));
        expect(html).to.include('aria-expanded="false" aria-haspopup="true"');
        expect(html).not.to.include("color-pop");
    });

    it("has no palette button without a color handler", () => {
        expect(renderToStaticMarkup(createElement(FlagButtons, {note: note("a"), onFlag: () => {}}))).not.to.include("Color:");
    });
});
