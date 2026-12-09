import type {Note} from "./api";

type OpenDependencies = {
    token: string | null;
    request: () => Promise<Note>;
    onOpen: (note: Note) => void;
    onExpired: (token: string | null) => void;
    status: (err: unknown) => number | undefined;
    message: (err: unknown) => string;
    setError: (message: string) => void;
};

export async function open_note(deps: OpenDependencies): Promise<"opened" | "expired" | "error"> {
    try {
        deps.onOpen(await deps.request());
        return "opened";
    }
    catch (err) {
        if (deps.status(err) === 401) {
            deps.onExpired(deps.token);
            return "expired";
        }
        deps.setError(deps.message(err));
        return "error";
    }
}
