import type {Note} from "./api";
import {is_rich} from "./rich_text.ts";

// numbers for the profile page
export function note_stats(notes: Note[]) {
    const last = notes.reduce<string | null>((max, n) => (!max || Date.parse(n.updatedAt) > Date.parse(max) ? n.updatedAt : max), null);
    return {
        total: notes.length,
        starred: notes.filter((n) => n.important).length,
        formatted: notes.filter((n) => is_rich(n.content)).length,
        lastUpdated: last,
    };
}

// "Ali Khan" -> "AK", one letter for one word, "?" when empty
export const initials = (name: string) =>
    name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0].toUpperCase()).join("") || "?";
