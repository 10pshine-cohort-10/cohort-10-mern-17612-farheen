import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {Note} from "../src/api";
import NoteList from "../src/component/NoteList.tsx";
import FlagButtons from "../src/component/FlagButtons.tsx";
import {order_notes, toggle_flag, with_flags, type FlagKey} from "../src/note_flags.ts";

const note = (id: string, over: Partial<Note> = {}): Note => ({
    id, title: id, content: "", createdAt: "2026-11-26T10:00:00.000Z", updatedAt: "2026-11-26T10:00:00.000Z", ...over,
});

// a fake PATCH /notes/:id/flags that remembers what it was sent
const fake_server = (start: {important: boolean}) => {
    const sent: Partial<Record<FlagKey, boolean>>[] = [];
    const state = {...start};
    const request = async(id: string, change: Partial<Record<FlagKey, boolean>>) => {
        sent.push(change);
        Object.assign(state, change);
        return {id, ...state};
    };
    return {sent, request};
};

describe("important: toggling", () => {
    it("stars a note, then unstars it", async () => {
        const server = fake_server({important: false});
        const starred = await toggle_flag(note("a"), "important", server.request);
        expect(starred.important).to.equal(true);
        const unstarred = await toggle_flag(starred, "important", server.request);
        expect(unstarred.important).to.equal(false);
        expect(server.sent).to.deep.equal([{important: true}, {important: false}]);
    });

    it("keeps the rest of the note when starring", async () => {
        const server = fake_server({important: false});
        const starred = await toggle_flag(note("a", {content: "milk"}), "important", server.request);
        expect(starred).to.include({important: true, title: "a", content: "milk"});
    });

    it("lets a failed request reach the caller", async () => {
        const fail = async() => { throw new Error("Note not found"); };
        let message = "";
        try {
            await toggle_flag(note("a"), "important", fail);
        }
        catch (e) {
            if (e instanceof Error) message = e.message;
        }
        expect(message).to.equal("Note not found");
    });

    it("adds the flags from GET /notes/flags to the list", () => {
        const list = with_flags([note("a"), note("b")], [{id: "b", important: true}]);
        expect(list[0].important).to.equal(undefined);
        expect(list[1]).to.include({important: true});
    });

    it("renders the star button with aria-pressed and a label", () => {
        const html = renderToStaticMarkup(createElement(FlagButtons, {note: note("Groceries", {important: true}), onFlag: () => {}}));
        expect(html).to.include('aria-pressed="true" aria-label="Important: Groceries"');
        expect(html.match(/<button/g)).to.have.length(1);
    });

    it("shows the buttons on every card when the list can flag", () => {
        const html = renderToStaticMarkup(createElement(NoteList, {notes: [note("a"), note("b", {important: true})], onOpen: () => {}, onFlag: () => {}}));
        expect(html.match(/aria-label="Important: /g)).to.have.length(2);
        expect(html).to.include('aria-pressed="true" aria-label="Important: b"');
    });
});

describe("important: filter", () => {
    it("keeps the order it was given", () => {
        expect(order_notes([note("a"), note("b")]).map((n) => n.id)).to.deep.equal(["a", "b"]);
    });

    it("Important only shows starred notes in the same order", () => {
        const list = [note("a", {important: true}), note("b"), note("c", {important: true})];
        expect(order_notes(list, true).map((n) => n.id)).to.deep.equal(["a", "c"]);
    });

    it("shows its own empty text when no note is important", () => {
        const html = renderToStaticMarkup(createElement(NoteList, {notes: order_notes([note("a")], true), onOpen: () => {}, emptyText: "No important notes yet."}));
        expect(html).to.include("No important notes yet.");
        expect(html).not.to.include("Nothing here yet");
    });
});
