import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import EditorActions, {EditorNotice} from "../src/component/EditorActions.tsx";
import NoteList from "../src/component/NoteList.tsx";
import {submit_note} from "../src/note_submit.ts";
import {open_note} from "../src/note_open.ts";
import type {Note} from "../src/api";

const existingNote: Note = {
    id: "n1",
    title: "Groceries",
    content: "milk",
    createdAt: "2026-11-26T10:00:00.000Z",
    updatedAt: "2026-11-26T10:00:00.000Z",
};

const dependencies = (overrides: Partial<Parameters<typeof submit_note>[0]> = {}) => ({
    title: "Groceries",
    content: "milk",
    token: "token",
    request: async () => existingNote,
    onSave: () => {},
    onExpired: () => {},
    status: () => undefined,
    message: () => "Save failed",
    ...overrides,
});

const renderActions = (busy: boolean) => renderToStaticMarkup(createElement(EditorActions, {
    busy, isEditing: true, onCancel: () => {},
}));

describe("update note: save validation", () => {
    it("rejects empty title and text without sending a request", async() => {
        let requests = 0;
        const result = await submit_note(dependencies({
            title: "",
            content: "",
            request: async() => { requests++; return existingNote; },
        }));
        expect(result).to.deep.equal({kind: "invalid", message: "Write a title or some text first"});
        expect(requests).to.equal(0);
    });

    it("rejects whitespace-only input without sending a request", async() => {
        let requests = 0;
        const result = await submit_note(dependencies({
            title: " \n ",
            content: "\t ",
            request: async() => { requests++; return existingNote; },
        }));
        expect(result.kind).to.equal("invalid");
        expect(requests).to.equal(0);
    });

    it("counts each emoji as one: accepts 200 characters, rejects 201 by the note length rule", async() => {
        let requests = 0;
        const send = async() => { requests++; return existingNote; };
        const accepted = await submit_note(dependencies({title: "a" + "😀".repeat(199), content: "", request: send}));
        expect(accepted.kind).to.equal("saved");
        expect(requests).to.equal(1);

        const rejected = await submit_note(dependencies({title: "😀".repeat(201), content: "", request: send}));
        expect(rejected).to.deep.equal({kind: "invalid", message: "Title is too long (200 characters max)"});
        expect(requests).to.equal(1);
    });
});

describe("update note: save failures and busy controls", () => {
    it("returns a visible save error without invoking the close-on-save callback", async() => {
        let saved = false;
        const result = await submit_note(dependencies({
            request: async() => { throw new Error("offline"); },
            onSave: () => { saved = true; },
            message: () => "Could not reach the server",
        }));
        expect(result).to.deep.equal({kind: "error", message: "Could not reach the server"});
        expect(saved).to.equal(false);
        const html = renderToStaticMarkup(createElement(EditorNotice, {message: result.message}));
        expect(html).to.include('role="alert"');
        expect(html).to.include("Could not reach the server");
    });

    it("disables Save, Back, and Cancel while saving", () => {
        const html = renderActions(true);
        expect(html).to.include(">Saving...</button>");
        expect(html.match(/disabled=""/g)).to.have.length(3);
    });

    it("calls the expired-session handler for a 401", async() => {
        let expiredToken: string | null = null;
        const result = await submit_note(dependencies({
            request: async() => { throw new Error("expired"); },
            status: () => 401,
            onExpired: (token) => { expiredToken = token; },
        }));
        expect(result.kind).to.equal("expired");
        expect(expiredToken).to.equal("token");
    });
});

describe("read notes: opening a missing note", () => {
    it("shows a 404 error while keeping the notes list visible", async() => {
        let opened = false;
        let error = "";
        const result = await open_note({
            token: "token",
            request: async() => { throw new Error("missing"); },
            onOpen: () => { opened = true; },
            onExpired: () => {},
            status: () => 404,
            message: () => "Note not found",
            setError: (message) => { error = message; },
        });
        expect(result).to.equal("error");
        expect(opened).to.equal(false);
        const html = renderToStaticMarkup(createElement(NoteList, {
            notes: [existingNote], msg: error, onOpen: () => {},
        }));
        expect(html).to.include('role="alert"');
        expect(html).to.include("Note not found");
        expect(html).to.include("Groceries");
        expect(html).to.not.equal("");
    });
});
