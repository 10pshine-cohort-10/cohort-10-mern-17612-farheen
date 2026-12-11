import {expect} from "chai";
import {delete_note} from "../src/note_delete.ts";

const dependencies = (overrides: Partial<Parameters<typeof delete_note>[0]> = {}) => {
    const notes = ["n1"];
    let error = "";
    let notice = "";
    let deleting = "";
    return {
        notes,
        state: () => ({error, notice, deleting}),
        deps: {
            id: "n1",
            token: "token",
            successMessage: "Note removed",
            inFlight: {current: false},
            request: async() => {},
            onRemove: () => { notes.splice(notes.indexOf("n1"), 1); },
            onExpired: () => {},
            status: () => undefined,
            message: () => "Could not reach the server",
            setError: (message: string) => { error = message; },
            setNotice: (message: string) => { notice = message; },
            setDeleting: (id: string) => { deleting = id; },
            ...overrides,
        },
    };
};

describe("delete note: request failures", () => {
    it("shows a failed delete error and keeps the note in the list", async() => {
        const test = dependencies({
            request: async() => { throw new Error("offline"); },
            status: () => 500,
        });
        const result = await delete_note(test.deps);
        expect(result).to.equal("error");
        expect(test.state().error).to.equal("Could not reach the server");
        expect(test.notes).to.deep.equal(["n1"]);
    });

    it("removes a note when delete reports it was already missing", async() => {
        const test = dependencies({
            request: async() => { throw new Error("missing"); },
            status: () => 404,
        });
        const result = await delete_note(test.deps);
        expect(result).to.equal("not-found");
        expect(test.notes).to.deep.equal([]);
    });

    it("does not send a second request while deletion is in progress", async() => {
        let finish: (() => void) | undefined;
        let requests = 0;
        const test = dependencies({
            request: () => {
                requests++;
                return new Promise<void>((resolve) => { finish = resolve; });
            },
        });
        const first = delete_note(test.deps);
        const second = await delete_note(test.deps);
        expect(second).to.equal("ignored");
        expect(requests).to.equal(1);
        finish?.();
        expect(await first).to.equal("deleted");
        expect(test.notes).to.deep.equal([]);
    });

    it("calls the expired-session handler for a 401", async() => {
        let expiredToken: string | null = null;
        const test = dependencies({
            request: async() => { throw new Error("expired"); },
            status: () => 401,
            onExpired: (token) => { expiredToken = token; },
        });
        const result = await delete_note(test.deps);
        expect(result).to.equal("expired");
        expect(expiredToken).to.equal("token");
        expect(test.notes).to.deep.equal(["n1"]);
    });
});
