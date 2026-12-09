import type {Note} from "./api";
import {check_note} from "./validate";

type SubmitDependencies = {
    note?: Note;
    title: string;
    content: string;
    token: string | null;
    request: (note: Note | undefined, title: string, content: string) => Promise<Note>;
    onSave: (note: Note) => void;
    onExpired: (token: string | null) => void;
    status: (err: unknown) => number | undefined;
    message: (err: unknown) => string;
};

export type SubmitResult =
    | {kind: "invalid"; message: string}
    | {kind: "saved"}
    | {kind: "expired"}
    | {kind: "error"; message: string};

export async function submit_note(deps: SubmitDependencies): Promise<SubmitResult> {
    const invalid = check_note(deps.title, deps.content);
    if (invalid) return {kind: "invalid", message: invalid};

    try {
        const note = await deps.request(deps.note, deps.title, deps.content);
        deps.onSave(note);
        return {kind: "saved"};
    }
    catch (err) {
        if (deps.status(err) === 401) {
            deps.onExpired(deps.token);
            return {kind: "expired"};
        }
        return {kind: "error", message: deps.message(err)};
    }
}
