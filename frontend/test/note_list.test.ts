import {expect} from "chai";
import {createElement, isValidElement, type ComponentProps, type ReactNode} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {Note} from "../src/api";
import NoteList from "../src/component/NoteList.tsx";
import {read_error} from "../src/read_error.ts";

type Props = ComponentProps<typeof NoteList>;

const defaults: Props = {notes: [], msg: "", deleting: "", onOpen: () => {}, onEdit: () => {}, onDelete: () => {}};

const render = (props: Partial<Props> = {}) =>
    renderToStaticMarkup(createElement(NoteList, {...defaults, ...props}));

const note = (over: Partial<Note> = {}) => ({
    id: "n1", title: "Groceries", content: "milk\neggs",
    createdAt: "2026-11-26T10:00:00.000Z", updatedAt: "2026-11-26T10:00:00.000Z", ...over,
});

describe("read notes: NoteList", () => {
    it("says it is loading while the list is null", () => {
        expect(render({notes: null})).to.include("Loading your notes...");
    });

    it("says there is nothing yet for an empty list", () => {
        const html = render({notes: []});
        expect(html).to.include("Nothing here yet");
        expect(html).to.not.include("<li");
    });

    it("shows a server error instead of a blank list when loading fails", () => {
        const html = render({notes: null, msg: "Server error"});
        expect(html).to.include('role="alert"');
        expect(html).to.include("Server error");
        expect(html).to.not.include("Nothing here yet");
    });

    it("renders a note without a title or content without crashing", () => {
        const html = render({notes: [note({title: undefined, content: undefined})]});
        expect(html).to.include("Untitled");
        expect(html).to.not.include("card-text");
    });

    it("shows a card for every note, in the order the backend sent", () => {
        const html = render({notes: [note({id: "n2", title: "Second"}), note()]});
        expect(html.match(/<li/g)).to.have.length(2);
        expect(html.indexOf("Second")).to.be.lessThan(html.indexOf("Groceries"));
    });

    it("renders each note title as a button", () => {
        expect(render({notes: [note()]})).to.include('<button class="title-btn" type="button">Groceries</button>');
    });

    it("switches between dark and light cards", () => {
        const html = render({notes: [note({id: "a"}), note({id: "b"}), note({id: "c"})]});
        expect(html.match(/card (dark|light)/g)).to.deep.equal(["card dark", "card light", "card dark"]);
    });

    it("shows Untitled for a note with only text", () => {
        const html = render({notes: [note({title: "", content: "just text"})]});
        expect(html).to.include("Untitled");
        expect(html).to.include("just text");
    });

    it("cuts long text to 160 characters with ...", () => {
        const html = render({notes: [note({content: "a".repeat(300)})]});
        expect(html).to.include("a".repeat(160) + "...");
        expect(html).to.not.include("a".repeat(161));
    });

    it("puts the last change date in a time tag", () => {
        expect(render({notes: [note()]})).to.include('dateTime="2026-11-26T10:00:00.000Z"');
    });

    it("escapes HTML in a note, so a title cannot add tags to the page", () => {
        const html = render({notes: [note({title: "<img src=x onerror=alert(1)>"})]});
        expect(html).to.not.include("<img");
        expect(html).to.include("&lt;img");
    });
});

describe("read notes: request errors", () => {
    it("returns a visible error for a server failure", () => {
        const expired = () => {};
        expect(read_error(500, "Server error", "token", expired)).to.equal("Server error");
    });

    it("calls the expired-session handler for a 401", () => {
        let expiredToken: string | null = null;
        const message = read_error(401, "Please log in first", "old-token", (token) => { expiredToken = token; });
        expect(expiredToken).to.equal("old-token");
        expect(message).to.equal("Your session expired. Please log in again.");
    });

    it("renders a 404 response as an error instead of a blank list", () => {
        const message = read_error(404, "Note not found", "token", () => {});
        const html = render({notes: null, msg: message});
        expect(html).to.include('role="alert"');
        expect(html).to.include("Note not found");
        expect(html).to.not.equal("");
    });
});

describe("update note: open a card", () => {
    it("makes the title a button and adds an Edit link named after the note", () => {
        const html = render({notes: [note(), note({id: "n2", title: ""})], onOpen: () => {}});
        expect(html.match(/class="title-btn"/g)).to.have.length(2);
        expect(html.match(/>Edit</g)).to.have.length(2);
        expect(html).to.include('aria-label="Edit Groceries"');
        expect(html).to.include('aria-label="Edit Untitled"');
    });
});

type ButtonProps = {children?: ReactNode; onClick?: () => void};

// every button in the list with its click handler, in page order
const buttons = (node: ReactNode): ButtonProps[] => {
    if (Array.isArray(node)) return node.flatMap(buttons);
    if (!isValidElement<ButtonProps>(node)) return [];
    return node.type === "button" ? [node.props] : buttons(node.props.children);
};

describe("read, edit and delete together", () => {
    it("the title opens the note, Edit edits it and Remove removes it", () => {
        const calls: string[] = [];
        const list = NoteList({...defaults, notes: [note()],
            onOpen: (n) => calls.push(`open ${n.id}`), onEdit: (n) => calls.push(`edit ${n.id}`), onDelete: (n) => calls.push(`remove ${n.id}`)});
        for (const b of buttons(list)) b.onClick?.();
        expect(calls).to.deep.equal(["open n1", "edit n1", "remove n1"]);
    });
});

describe("delete note: Remove link", () => {
    const props = {onOpen: () => {}, onDelete: () => {}, msg: "", deleting: ""};

    it("gives every card a Remove link named after the note", () => {
        const html = render({...props, notes: [note(), note({id: "n2", title: "Work"})]});
        expect(html.match(/>Remove</g)).to.have.length(2);
        expect(html).to.include('aria-label="Remove Groceries"');
        expect(html).to.include('aria-label="Remove Work"');
    });

    it("shows Removing... on the note being removed and blocks other removes", () => {
        const html = render({...props, deleting: "n1", notes: [note(), note({id: "n2", title: "Work"})]});
        expect(html).to.include("Removing...");
        expect(html.match(/>Remove</g)).to.have.length(1);
        expect(html.match(/disabled=""/g)).to.have.length(2);
    });

    it("shows a failed remove as an alert above the cards", () => {
        const html = render({...props, msg: "Could not reach the server", notes: [note()]});
        expect(html).to.include('role="alert"');
        expect(html).to.include("Could not reach the server");
    });
});
