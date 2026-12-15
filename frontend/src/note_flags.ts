import type {Note} from "./api";

export type FlagKey = "important";
export type FlagsView = {id: string; important: boolean};
export type FlagRequest = (id: string, change: Partial<Record<FlagKey, boolean>>) => Promise<FlagsView>;

// the Important only filter; the order the notes came in is kept
export const order_notes = (notes: Note[], important_only = false) => (important_only ? notes.filter((n) => n.important) : notes);

// GET /api/notes has no flags, they come from GET /api/notes/flags
export const with_flags = (notes: Note[], flags: FlagsView[]) => {
    const by_id = new Map(flags.map((f) => [f.id, f]));
    return notes.map((n) => {
        const f = by_id.get(n.id);
        return f ? {...n, important: f.important} : n;
    });
};

// flips the star on the server and returns the note with the value the server saved
export async function toggle_flag(note: Note, key: FlagKey, request: FlagRequest): Promise<Note> {
    const saved = await request(note.id, {[key]: !note[key]});
    return {...note, important: saved.important};
}
