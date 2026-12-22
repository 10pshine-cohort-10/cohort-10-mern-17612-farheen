/** @jest-environment jsdom */
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import {api, type Note} from "../src/api";
import Editor from "../src/component/Editor.tsx";

jest.mock("../src/api", () => ({
    api: {post: jest.fn(), put: jest.fn(), patch: jest.fn()},
    error_message: (e: Error) => e.message,
    error_status: () => undefined,
}));

const http = api as unknown as Record<"post" | "put" | "patch", jest.Mock>;
const note: Note = {id: "n1", title: "Plan", content: "text", labels: ["Work"], createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z"};
const click = (name: string) => fireEvent.click(screen.getByRole("button", {name}));

function open(existing?: Note) {
    const onSave = jest.fn();
    render(<Editor note={existing} allLabels={["Home", "Work"]} onSave={onSave} onCancel={() => {}} onExpired={() => {}} />);
    return onSave;
}
function type_label(text: string) {
    fireEvent.change(screen.getByLabelText("New label"), {target: {value: text}});
    fireEvent.keyDown(screen.getByLabelText("New label"), {key: "Enter"});
}

beforeEach(() => {
    jest.resetAllMocks();
    document.queryCommandState = () => false; // jsdom has none
    http.post.mockResolvedValue({data: {...note, labels: undefined}});
    http.put.mockResolvedValue({data: {...note, labels: undefined}});
    http.patch.mockImplementation(async (_url: string, body: {labels: string[]}) => ({data: {id: "n1", labels: body.labels}}));
});

describe("labels in the editor", () => {
    it("a new note is saved with the labels picked and typed", async () => {
        const onSave = open();
        fireEvent.change(screen.getByLabelText("Note title"), {target: {value: "Plan"}});
        const box = screen.getByRole("textbox", {name: "Note text"});
        box.innerHTML = "text";
        fireEvent.input(box);
        click("Add label");
        fireEvent.click(screen.getByLabelText("Home"));
        type_label("Family");
        expect(http.post).not.toHaveBeenCalled(); // Enter adds the label, it does not save the note
        click("Save");
        await waitFor(() => expect(onSave).toHaveBeenCalled());
        expect(http.patch).toHaveBeenCalledWith("/api/notes/n1/labels", {labels: ["Home", "Family"]});
        expect(onSave.mock.calls[0][0].labels).toEqual(["Home", "Family"]);
    });

    it("an existing note shows its labels, and one can be removed", async () => {
        const onSave = open(note);
        click("Remove label Work");
        click("Save changes");
        await waitFor(() => expect(onSave).toHaveBeenCalled());
        expect(http.patch).toHaveBeenCalledWith("/api/notes/n1/labels", {labels: []});
    });

    it("sends nothing about labels when they did not change", async () => {
        const onSave = open(note);
        click("Save changes");
        await waitFor(() => expect(onSave).toHaveBeenCalled());
        expect(http.patch).not.toHaveBeenCalled();
    });

    it("refuses numbers, scripts, doubles and an eleventh label", () => {
        open({...note, labels: [..."abcdefghi"]});
        click("Change labels");
        for (const [text, problem] of [["Work 1", /only letters/], ["<script>", /only letters/], ["A", /already has/], ["", /Type a label/]] as const) {
            type_label(text);
            expect(screen.getByText(problem)).toBeTruthy();
        }
        type_label("j");
        type_label("k");
        expect(screen.getByText(/at most 10 labels/)).toBeTruthy();
        expect((screen.getByLabelText("Home") as HTMLInputElement).disabled).toBe(true);
    });

    it("says so when the note is saved but its labels are not", async () => {
        http.patch.mockRejectedValue(new Error("No connection"));
        const onSave = open(note);
        click("Remove label Work");
        click("Save changes");
        await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.anything(), "The note is saved, but its labels are not: No connection"));
    });

    it("says so when the note is saved but its title style is not", async () => {
        http.patch.mockRejectedValue(new Error("No connection"));
        const onSave = open(note);
        click("Normal");
        click("Save changes");
        await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.anything(), "The note is saved, but its title style is not: No connection"));
    });
});
