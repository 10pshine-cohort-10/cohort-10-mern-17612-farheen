import type {Note} from "./api";
import {is_rich, to_plain} from "./rich_text.ts";
import {time_label} from "./note_time.ts";
import {card_colors} from "./note_colors.ts";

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

// rows for a card's Details popup: what you would want to know about one note at a glance
export function note_details(note: Note): [string, string][] {
    const text = to_plain(note.content ?? "").trim();
    const words = text ? text.split(/\s+/).length : 0;
    const status = [note.important && "Starred", note.archived && "Archived"].filter(Boolean).join(", ");
    return [
        ["Created", time_label(note.createdAt)],
        ["Updated", time_label(note.updatedAt)],
        ["Words", String(words)],
        ["Characters", String([...text].length)],
        ["Labels", note.labels?.length ? note.labels.join(", ") : "None"],
        ["Color", card_colors.find((c) => c.name === (note.color ?? "default"))?.label ?? "Default"],
        ["Status", status || "Active"],
    ];
}
