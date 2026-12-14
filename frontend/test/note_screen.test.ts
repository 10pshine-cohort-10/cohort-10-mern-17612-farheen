import {expect} from "chai";
import type {Note} from "../src/api";
import {note_screen_reducer} from "../src/note_screen";

const note: Note = {
    id: "n1",
    title: "Groceries",
    content: "Milk and eggs",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("dashboard note modes", () => {
    it("opens a clicked note in the dashboard view without changing routes", () => {
        const screen = note_screen_reducer({type: "list"}, {type: "open", note});
        expect(screen).to.deep.equal({type: "view", note});
    });

    it("keeps a viewed note in view mode only", () => {
        const screen = note_screen_reducer({type: "list"}, {type: "open", note});
        expect(screen.type).to.equal("view");
        expect(screen).to.not.have.property("editor");
    });

    it("opens the editor only and returns to view on Back", () => {
        const viewed = note_screen_reducer({type: "list"}, {type: "open", note});
        const editing = note_screen_reducer(viewed, {type: "edit", note});
        expect(editing).to.deep.equal({type: "edit", note});
        const back = note_screen_reducer(editing, {type: "back"});
        expect(back).to.deep.equal({type: "view", note});
    });
});
