import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {Note} from "../src/api";
import NoteList from "../src/component/NoteList.tsx";

const note = (content: string): Note => ({id: "n1", title: "Long", content, createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z"});
const render = (content: string) => renderToStaticMarkup(createElement(NoteList, {notes: [note(content)], onOpen: () => {}}));

describe("expand a long note on its card", () => {
    it("has no toggle at 160 characters or less", () => {
        expect(render("a".repeat(160))).not.to.include("Show more");
    });

    it("shows a collapsed toggle from 161 characters", () => {
        const html = render("a".repeat(161));
        expect(html).to.include('aria-expanded="false" aria-controls="note-text-n1">Show more</button>');
        expect(html).to.include('<p class="card-text" id="note-text-n1">');
        expect(html).to.include(`${"a".repeat(160)}...`);
    });

    it("counts formatted notes by their text, not their tags", () => {
        expect(render(`<b>${"a".repeat(150)}</b>`)).not.to.include("Show more");
    });
});
