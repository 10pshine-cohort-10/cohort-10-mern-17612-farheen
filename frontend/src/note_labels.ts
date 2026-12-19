import type {Note} from "./api";

// same limits as backend/services/labels.js
export const label_max = 30;
export const labels_max = 10;

const letters = /^[\p{L}\p{M} ]+$/u; // any language; no digits, symbols or tags
const letters_msg = "Use only letters and spaces in a label";

export type LabelsView = {id: string; labels: string[]};

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

// GET /api/notes has no labels, they come from GET /api/notes/labels
export const with_labels = (notes: Note[], list: LabelsView[]) => {
    const by_id = new Map(list.map((l) => [l.id, l.labels]));
    return notes.map((n) => (by_id.has(n.id) ? {...n, labels: by_id.get(n.id)} : n));
};

// every label in use, once each (first spelling wins), A to Z
export const all_labels = (notes: Note[]) => {
    const seen: string[] = [];
    for (const n of notes) for (const l of n.labels ?? []) if (!seen.some((s) => same(s, l))) seen.push(l);
    return seen.sort((a, b) => a.localeCompare(b, undefined, {sensitivity: "base"}));
};

// notes that have the label; "" means no label filter
export const label_filter = (notes: Note[], label: string) => (label ? notes.filter((n) => (n.labels ?? []).some((l) => same(l, label))) : notes);

// adds the label, or removes it when the note already has it
export const toggle_label = (labels: string[], label: string) =>
    (labels.some((l) => same(l, label)) ? labels.filter((l) => !same(l, label)) : [...labels, label]);

// checks a new label typed in the picker: "" when it is fine, otherwise the reason
export const label_problem = (label: string, current: string[]) => {
    const t = label.trim();
    if (!t) return "Type a label name";
    if ([...t].length > label_max) return `A label can have at most ${label_max} characters`;
    if (!letters.test(t)) return letters_msg;
    if (current.some((l) => same(l, t))) return "This note already has that label";
    if (current.length >= labels_max) return `A note can have at most ${labels_max} labels`;
    return "";
};

// ---- the Labels page ----

// the page's labels plus every label used on a note, once each (first spelling wins), A to Z
export const merge_labels = (kept: string[], notes: Note[]) => all_labels([{labels: kept} as Note, ...notes]);

// how many notes use each label
export const label_counts = (notes: Note[]) => {
    const counts = new Map<string, number>();
    for (const n of notes) for (const l of n.labels ?? []) counts.set(l.toLowerCase(), (counts.get(l.toLowerCase()) ?? 0) + 1);
    return (label: string) => counts.get(label.toLowerCase()) ?? 0;
};

// a note's labels with one renamed (or removed when next is ""), without duplicates
export const rename_in = (labels: string[], old: string, next: string) => {
    const out: string[] = [];
    for (const l of labels) {
        const v = same(l, old) ? next : l;
        if (v && !out.some((o) => same(o, v))) out.push(v);
    }
    return out;
};

// checks a label name typed on the Labels page; "except" is the label being renamed
export const page_label_problem = (name: string, existing: string[], except = "") => {
    const t = name.trim();
    if (!t) return "Type a label name";
    if ([...t].length > label_max) return `A label can have at most ${label_max} characters`;
    if (!letters.test(t) && t !== except) return letters_msg; // an old label may keep its name
    if (existing.some((l) => same(l, t) && !same(l, except))) return "That label already exists";
    return "";
};
