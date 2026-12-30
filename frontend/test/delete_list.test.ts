import {expect} from "chai";
import {createElement, type ComponentProps} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {Note} from "../src/api";
import NoteList from "../src/component/NoteList.tsx";

const render = (props: Partial<ComponentProps<typeof NoteList>>) => renderToStaticMarkup(createElement(NoteList, {
    ...props,
    notes: props.notes ?? [],
    msg: props.msg ?? "",
    listMsg: props.listMsg ?? "",
    deleting: props.deleting ?? "",
    onOpen: props.onOpen ?? (() => {}),
    onDelete: props.onDelete ?? (() => {}),
}));

const note = (over: Partial<Note> = {}) => ({
    id: "n1", title: "Groceries", content: "milk\neggs",
    createdAt: "2026-11-26T10:00:00.000Z", updatedAt: "2026-11-26T10:00:00.000Z", ...over,
});

describe("delete note: NoteList", () => {
    it("gives every card a Remove link named after the note", () => {
        const html = render({notes: [note(), note({id: "n2", title: "Work"})]});
        expect(html.match(/>Remove</g)).to.have.length(2);
        expect(html).to.include('aria-label="Remove Groceries"');
        expect(html).to.include('aria-label="Remove Work"');
    });

    it("shows Removing... on the note being removed and blocks other removes", () => {
        const html = render({deleting: "n1", notes: [note(), note({id: "n2", title: "Work"})]});
        expect(html).to.include("Removing...");
        expect(html.match(/>Remove</g)).to.have.length(1);
        expect(html.match(/disabled=""/g)).to.have.length(2);
    });

    it("shows a failed remove alert while keeping cards visible", () => {
        const html = render({listMsg: "Could not reach the server", notes: [note()]});
        expect(html).to.include('role="alert"');
        expect(html).to.include("Could not reach the server");
        expect(html).to.include("<li");
    });
});
