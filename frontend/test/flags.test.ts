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
const fake_server = (start: {important: boolean; pinned: boolean}) => {
    const sent: Partial<Record<FlagKey, boolean>>[] = [];
    const state = {...start};
    const request = async(id: string, change: Partial<Record<FlagKey, boolean>>) => {
        sent.push(change);
        Object.assign(state, change);
        return {id, ...state};
    };
    return {sent, request};
};

describe("important and pin: toggling", () => {
    it("stars a note, then unstars it", async () => {
        const server = fake_server({important: false, pinned: false});
        const starred = await toggle_flag(note("a"), "important", server.request);
        expect(starred.important).to.equal(true);
        const unstarred = await toggle_flag(starred, "important", server.request);
        expect(unstarred.important).to.equal(false);
        expect(server.sent).to.deep.equal([{important: true}, {important: false}]);
    });

    it("pins a note without touching important", async () => {
        const server = fake_server({important: true, pinned: false});
        const pinned = await toggle_flag(note("a", {important: true}), "pinned", server.request);
        expect(pinned).to.include({pinned: true, important: true, title: "a"});
        expect(server.sent).to.deep.equal([{pinned: true}]);
    });

    it("lets a failed request reach the caller", async () => {
        const fail = async() => { throw new Error("Note not found"); };
        let message = "";
        try {
            await toggle_flag(note("a"), "pinned", fail);
        }
        catch (e) {
            if (e instanceof Error) message = e.message;
        }
        expect(message).to.equal("Note not found");
    });

    it("adds the flags from GET /notes/flags to the list", () => {
        const list = with_flags([note("a"), note("b")], [{id: "b", important: true, pinned: true}]);
        expect(list[0].important).to.equal(undefined);
        expect(list[1]).to.include({important: true, pinned: true});
    });

    it("renders star and pin buttons with aria-pressed and labels", () => {
        const html = renderToStaticMarkup(createElement(FlagButtons, {note: note("Groceries", {important: true}), onFlag: () => {}}));
        expect(html).to.include('aria-pressed="true" aria-label="Important: Groceries"');
        expect(html).to.include('aria-pressed="false" aria-label="Pin: Groceries"');
    });

    it("shows the buttons on every card when the list can flag", () => {
        const html = renderToStaticMarkup(createElement(NoteList, {notes: [note("a"), note("b", {pinned: true})], onOpen: () => {}, onFlag: () => {}}));
        expect(html.match(/aria-label="Important: /g)).to.have.length(2);
        expect(html).to.include('aria-pressed="true" aria-label="Pin: b"');
    });
});

describe("important and pin: order and filter", () => {
    it("puts pinned notes first and keeps the rest in order", () => {
        const list = [note("a"), note("b", {pinned: true}), note("c"), note("d", {pinned: true})];
        expect(order_notes(list).map((n) => n.id)).to.deep.equal(["b", "d", "a", "c"]);
    });

    it("keeps the order when nothing is pinned", () => {
        expect(order_notes([note("a"), note("b")]).map((n) => n.id)).to.deep.equal(["a", "b"]);
    });

    it("Important only shows starred notes, pinned still first", () => {
        const list = [note("a", {important: true}), note("b"), note("c", {important: true, pinned: true})];
        expect(order_notes(list, true).map((n) => n.id)).to.deep.equal(["c", "a"]);
    });

    it("shows its own empty text when no note is important", () => {
        const html = renderToStaticMarkup(createElement(NoteList, {notes: order_notes([note("a")], true), onOpen: () => {}, emptyText: "No important notes yet."}));
        expect(html).to.include("No important notes yet.");
        expect(html).not.to.include("Nothing here yet");
    });
});
