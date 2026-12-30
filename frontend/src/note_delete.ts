type DeleteDependencies = {
    id: string;
    token: string | null;
    successMessage: string;
    inFlight: {current: boolean};
    request: () => Promise<void>;
    onRemove: () => void;
    onExpired: (token: string | null) => void;
    status: (err: unknown) => number | undefined;
    message: (err: unknown) => string;
    setError: (message: string) => void;
    setNotice: (message: string) => void;
    setDeleting: (id: string) => void;
};

export type DeleteResult = "ignored" | "deleted" | "not-found" | "expired" | "error";

export async function delete_note(deps: DeleteDependencies): Promise<DeleteResult> {
    if (deps.inFlight.current) return "ignored";
    deps.inFlight.current = true;
    deps.setError("");
    deps.setNotice("");
    deps.setDeleting(deps.id);
    try {
        await deps.request();
        deps.onRemove();
        deps.setNotice(deps.successMessage);
        return "deleted";
    }
    catch (err) {
        if (deps.status(err) === 404) {
            deps.onRemove();
            return "not-found";
        }
        if (deps.status(err) === 401) {
            deps.onExpired(deps.token);
            return "expired";
        }
        deps.setError(deps.message(err));
        return "error";
    }
    finally {
        deps.inFlight.current = false;
        deps.setDeleting("");
    }
}
