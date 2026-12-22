/** @jest-environment jsdom */
// whole screens in a (simulated) browser, with the API and the live connection replaced
import {act, fireEvent, render, screen, waitFor} from "@testing-library/react";
import {api} from "../src/api";
import Dashboard from "../src/component/Dashboard.tsx";
import Login from "../src/component/Login.tsx";
import Signup from "../src/component/Signup.tsx";

jest.mock("../src/api", () => ({
    api: {get: jest.fn(), post: jest.fn(), put: jest.fn(), patch: jest.fn(), delete: jest.fn(), defaults: {baseURL: "http://test"}},
    error_message: (e: Error) => e.message,
    error_status: (e: {status?: number}) => e.status,
}));
const mock_live: {changed?: () => void; closed: number} = {closed: 0};
jest.mock("socket.io-client", () => ({
    io: () => ({on: (_name: string, fn: () => void) => { mock_live.changed = fn; }, io: {on: () => {}}, close: () => { mock_live.closed++; }}),
}));

const http = api as unknown as Record<"get" | "post", jest.Mock>;
const note = (id: string, title: string) => ({id, title, content: "text", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z"});
let notes = [note("n1", "Groceries")];
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), {target: {value}});

beforeEach(() => {
    jest.clearAllMocks();
    notes = [note("n1", "Groceries")];
    mock_live.closed = 0;
    localStorage.clear();
    window.location.hash = "";
    window.scrollTo = () => {}; // jsdom has none
    window.matchMedia ??= (() => ({matches: false})) as never; // jsdom has none
    HTMLDialogElement.prototype.showModal = function () { this.open = true; }; // jsdom has neither
    HTMLDialogElement.prototype.close = function () { this.open = false; };
    http.get.mockImplementation(async (url: string) => ({data: url === "/api/me" ? {id: "u", name: "Ali Khan", email: "ali@example.com"}
        : url === "/api/labels" ? {labels: []} : url === "/api/notes" ? notes : []}));
});

describe("sign in", () => {
    const open = (onLogin = jest.fn()) => { render(<Login notice="" onLogin={onLogin} goSignup={jest.fn()} goForgot={jest.fn()} />); return onLogin; };

    it("sends nothing while the fields are empty", () => {
        open();
        fireEvent.click(screen.getByRole("button", {name: "Sign in"}));
        expect(screen.getByText("Email is required")).toBeTruthy();
        expect(http.post).not.toHaveBeenCalled();
    });

    it("keeps the token and goes on when the password is right", async () => {
        http.post.mockResolvedValue({data: {token: "t1"}});
        const onLogin = open();
        type("Email", "ali@example.com");
        type("Password", "Abcdef1!");
        fireEvent.click(screen.getByRole("button", {name: "Sign in"}));
        await waitFor(() => expect(onLogin).toHaveBeenCalled());
        expect(localStorage.getItem("token")).toBe("t1");
    });

    it("shows the server's message when it is wrong", async () => {
        http.post.mockRejectedValue(new Error("Wrong email or password"));
        const onLogin = open();
        type("Email", "ali@example.com");
        type("Password", "nope");
        fireEvent.click(screen.getByRole("button", {name: "Sign in"}));
        expect((await screen.findByRole("alert")).textContent).toBe("Wrong email or password");
        expect(onLogin).not.toHaveBeenCalled();
    });
});

describe("sign up", () => {
    it("a 21 character name shows its message while typing, 20 does not", () => {
        render(<Signup goLogin={jest.fn()} />);
        type("Name", "a".repeat(20));
        expect(screen.queryByText("Name needs 2 to 20 characters")).toBeNull();
        type("Name", "a".repeat(21));
        expect(screen.getByText("Name needs 2 to 20 characters")).toBeTruthy();
    });
});

describe("dashboard", () => {
    const open = async () => {
        const page = render(<Dashboard onLogout={jest.fn()} />);
        await screen.findByRole("button", {name: "Groceries"});
        return page;
    };

    it("shows a note added in another tab, without a reload, and disconnects when closed", async () => {
        const page = await open();
        notes = [note("n2", "From my phone"), ...notes];
        act(() => mock_live.changed?.());
        expect(await screen.findByRole("button", {name: "From my phone"})).toBeTruthy();
        page.unmount();
        expect(mock_live.closed).toBe(1);
    });

    it("filters by the search text", async () => {
        notes.push(note("n2", "Travel"));
        await open();
        type("Search notes", "trav");
        expect(screen.getByRole("button", {name: "Travel"})).toBeTruthy();
        expect(screen.queryByRole("button", {name: "Groceries"})).toBeNull();
    });

    const choose = async (text: string, name = "notes.json") => {
        await open();
        const bytes = new TextEncoder().encode(text);
        const file = {name, size: bytes.length, arrayBuffer: async () => bytes.buffer};
        fireEvent.change(screen.getByLabelText("Import notes"), {target: {files: [file]}});
    };

    it("imports a file and says how many notes were added", async () => {
        http.post.mockResolvedValue({data: {imported: 1, skipped: [{note: 2, reason: "Already in your notes"}]}});
        await choose('{"notes":[{"title":"A"},{"title":"B"}]}');
        expect(await screen.findByText("1 note imported. 1 note skipped: note 2 (Already in your notes).")).toBeTruthy();
        expect(http.post).toHaveBeenCalledWith("/api/notes/import", {notes: [{title: "A"}, {title: "B"}]}, {timeout: 60000});
    });

    it("each note exports as Word, text or JSON, from its card and from the table", async () => {
        await open();
        const names: string[] = [];
        URL.createObjectURL = () => "blob:x";
        URL.revokeObjectURL = () => {};
        jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) { names.push(this.download); });
        const save_as = async (label: string, type: RegExp) => {
            fireEvent.click(screen.getByRole("button", {name: label}));
            fireEvent.click(screen.getByRole("button", {name: type}));
            await waitFor(() => expect(screen.queryByText("Export as")).toBeNull(), {timeout: 10000});
        };
        await save_as("Export: Groceries", /^Word/);
        await save_as("Export: Groceries", /^Text/);
        fireEvent.click(screen.getByRole("button", {name: "Table"}));
        await save_as("Export Groceries", /^JSON/);
        expect(names).toEqual(["Groceries.docx", "Groceries.txt", "Groceries.json"]);
    });

    it("the profile page exports all notes and has no import", async () => {
        await open();
        fireEvent.click(screen.getByRole("button", {name: "Profile: Ali Khan"}));
        expect(screen.getByRole("button", {name: "Export notes"})).toBeTruthy();
        expect(screen.queryByLabelText("Import notes")).toBeNull();
    });

    it("imports a text file as a note, and says which files it takes", async () => {
        http.post.mockResolvedValue({data: {imported: 1, skipped: []}});
        await choose("Shopping\r\n\r\nmilk & eggs\r\n<b>", "list.txt");
        expect(await screen.findByText("1 note imported.")).toBeTruthy();
        expect(http.post).toHaveBeenCalledWith("/api/notes/import", {notes: [{title: "Shopping", content: "milk &amp; eggs<br>&lt;b&gt;"}]}, {timeout: 60000});
        expect(screen.getByText("You can import Word (.docx), text (.txt) and JSON (.json) files.")).toBeTruthy();
    });

    it("a link to the profile or the notes leaves the Labels page", async () => {
        await open();
        const go = (hash: string) => act(() => { window.location.hash = hash; window.dispatchEvent(new HashChangeEvent("hashchange")); });
        fireEvent.click(screen.getByRole("button", {name: "Edit labels"}));
        expect(screen.getByRole("heading", {name: "Edit labels"})).toBeTruthy();
        go("#profile");
        expect(screen.getByRole("button", {name: "Export notes"})).toBeTruthy();
        fireEvent.click(screen.getByRole("button", {name: "Edit labels"}));
        go("#notes");
        expect(screen.queryByRole("heading", {name: "Edit labels"})).toBeNull();
        expect(screen.getByRole("button", {name: "Groceries"})).toBeTruthy();
    });

    it("a good live refresh clears the error from a failed first load", async () => {
        const get = http.get.getMockImplementation()!;
        http.get.mockImplementation(async (url: string) => { if (url === "/api/notes") throw new Error("No connection"); return get(url); });
        render(<Dashboard onLogout={jest.fn()} />);
        expect((await screen.findByRole("alert")).textContent).toBe("No connection");
        http.get.mockImplementation(get);
        act(() => mock_live.changed?.());
        expect(await screen.findByRole("button", {name: "Groceries"})).toBeTruthy();
        expect(screen.queryByText("No connection")).toBeNull();
    });

    it("shows the error when Edit fails from an open note", async () => {
        await open();
        fireEvent.click(screen.getByRole("button", {name: "Groceries"}));
        await screen.findByRole("region", {name: "note view"});
        http.get.mockRejectedValue(new Error("Note not found"));
        fireEvent.click(screen.getByRole("button", {name: "Edit Groceries"}));
        expect((await screen.findByRole("alert")).textContent).toBe("Note not found");
    });

    it("refuses a wrong file without sending it", async () => {
        await choose("not json");
        expect((await screen.findByRole("alert")).textContent).toBe("This is not a Quick Notes export file");
        expect(http.post).not.toHaveBeenCalled();
    });
});
