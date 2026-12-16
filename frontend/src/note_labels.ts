import type {Note} from "./api";

// same limits as backend/services/labels.js
export const label_max = 30;
export const labels_max = 10;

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
    if (current.some((l) => same(l, t))) return "This note already has that label";
    if (current.length >= labels_max) return `A note can have at most ${labels_max} labels`;
    return "";
};
