import type {Note} from "./api";
import {to_plain} from "./rich_text.ts";

export type NoteSort = "newest" | "oldest";

export function search_notes(notes: Note[], query: string, sort: NoteSort): Note[] {
    const term = query.trim().toLowerCase();
    return notes
        .filter((note) => !term || `${note.title} ${to_plain(note.content)}`.toLowerCase().includes(term))
        .sort((a, b) => {
            const difference = Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
            return sort === "newest" ? -difference : difference;
        });
}

// the list's empty message: a search with no match, an empty Important filter, or the default text
export function empty_text(query: string, important_only: boolean): string | undefined {
    if (query.trim()) return "No notes match your search.";
    if (important_only) return "No important notes yet. Star a note to see it here.";
    return undefined;
}
