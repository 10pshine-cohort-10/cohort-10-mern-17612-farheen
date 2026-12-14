import type {Note} from "./api";

export type NoteSort = "newest" | "oldest";

export function search_notes(notes: Note[], query: string, sort: NoteSort): Note[] {
    const term = query.trim().toLowerCase();
    return notes
        .filter((note) => !term || `${note.title} ${note.content}`.toLowerCase().includes(term))
        .sort((a, b) => {
            const difference = Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
            return sort === "newest" ? -difference : difference;
        });
}
