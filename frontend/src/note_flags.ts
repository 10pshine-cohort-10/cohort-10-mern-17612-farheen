import type {Note} from "./api";

export type FlagKey = "important" | "pinned";
export type FlagsView = {id: string; important: boolean; pinned: boolean};
export type FlagRequest = (id: string, change: Partial<Record<FlagKey, boolean>>) => Promise<FlagsView>;

// pinned notes first, the rest keep the order they came in
export const order_notes = (notes: Note[], important_only = false) => {
    const list = important_only ? notes.filter((n) => n.important) : notes;
    return [...list.filter((n) => n.pinned), ...list.filter((n) => !n.pinned)];
};

// GET /api/notes has no flags, they come from GET /api/notes/flags
export const with_flags = (notes: Note[], flags: FlagsView[]) => {
    const by_id = new Map(flags.map((f) => [f.id, f]));
    return notes.map((n) => {
        const f = by_id.get(n.id);
        return f ? {...n, important: f.important, pinned: f.pinned} : n;
    });
};

// flips one flag on the server and returns the note with the flags the server saved
export async function toggle_flag(note: Note, key: FlagKey, request: FlagRequest): Promise<Note> {
    const saved = await request(note.id, {[key]: !note[key]});
    return {...note, important: saved.important, pinned: saved.pinned};
}
