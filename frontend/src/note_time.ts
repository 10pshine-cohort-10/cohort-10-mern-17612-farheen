import type {Note} from "./api";

export type TimeSort = "created-desc" | "created-asc" | "updated-desc";

export const sort_options: {value: TimeSort; label: string}[] = [
    {value: "created-desc", label: "Latest created"},
    {value: "created-asc", label: "Oldest created"},
    {value: "updated-desc", label: "Recently updated"},
];

const field = (sort: TimeSort) => (sort === "updated-desc" ? "updatedAt" : "createdAt");

// newest or oldest first by created or updated time; pinned first is done after this by order_notes
export function sort_notes(notes: Note[], sort: TimeSort): Note[] {
    const key = field(sort);
    const dir = sort === "created-asc" ? 1 : -1;
    return [...notes].sort((a, b) => dir * (Date.parse(a[key]) - Date.parse(b[key])));
}

// local date and time, e.g. "Dec 15, 2026, 8:41 PM"
export const time_label = (iso: string) => new Date(iso).toLocaleString(undefined, {dateStyle: "medium", timeStyle: "short"});

const day_key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

// "Today", "Yesterday", or the date, in the user's local time
export function day_label(iso: string, now = new Date()): string {
    const d = new Date(iso);
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    if (day_key(d) === day_key(now)) return "Today";
    if (day_key(d) === day_key(yesterday)) return "Yesterday";
    return d.toLocaleDateString(undefined, {dateStyle: "medium"});
}

// groups already sorted notes by local day of the sort's time field, keeping their order
export function group_by_day(notes: Note[], sort: TimeSort, now = new Date()): {label: string; notes: Note[]}[] {
    const key = field(sort);
    const groups: {label: string; notes: Note[]}[] = [];
    for (const n of notes) {
        const label = day_label(n[key], now);
        const last = groups.at(-1);
        if (last && last.label === label) last.notes.push(n);
        else groups.push({label, notes: [n]});
    }
    return groups;
}
