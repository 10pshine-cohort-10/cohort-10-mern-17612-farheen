import type {Note} from "./api";
import {has_words, note_body, plain_to_html, to_plain} from "./rich_text.ts";

export const export_formats = [
    {value: "docx", label: "Word (.docx)", hint: "Keeps the formatting and colors"},
    {value: "txt", label: "Text (.txt)", hint: "Only the words"},
    {value: "json", label: "JSON (.json)", hint: "A full copy, with labels and dates"},
] as const;
export type ExportFormat = typeof export_formats[number]["value"];

export type ImportResult = {imported: number; skipped: {note: number; reason: string}[]};

const file_max = 10 * 1024 * 1024; // same limit as the backend (server.js)
const notes_max = 1000; // notes in one file, same as the backend (import_notes.js)

// the export file: everything a note has except its id, which belongs to this account
export const export_text = (notes: Note[]) =>
    JSON.stringify({app: "quick-notes", version: 1, notes: notes.map(({id: _id, ...n}) => n)}, null, 2);

// a big backup is split into files that can each be imported again: at most 1000 notes and 9 MB, leaving room under 10 MB
export function export_parts(notes: Note[], part_max = 9 * 1024 * 1024): string[] {
    const parts: Note[][] = [[]];
    let size = 0;
    for (const n of notes) {
        const part = parts[parts.length - 1];
        const bytes = new TextEncoder().encode(JSON.stringify(n, null, 4)).length; // 4: a little more than its place in the file takes
        if (part.length && (part.length >= notes_max || size + bytes > part_max)) {
            parts.push([n]);
            size = bytes;
        }
        else {
            part.push(n);
            size += bytes;
        }
    }
    return parts.map(export_text);
}

// a file name from the note's title, without characters Windows refuses, e.g. "Trip: day 1" -> "Trip-day-1"
export const note_file_name = (title: string) =>
    [...title.replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim()].slice(0, 50).join("").trim().replace(/ /g, "-") || "Untitled";

export const all_notes_name = () => `quick-notes-${new Date().toLocaleDateString("en-CA")}`;

const notes_line = "\n----------------------------------------\n\n"; // between two notes in a text file

// the words only; list items keep their dash or number
export function notes_text(notes: Note[]) {
    return notes.map((n) => {
        const body = note_body(n.content);
        for (const list of body.querySelectorAll("ul, ol")) {
            [...list.children].filter((c) => c.tagName === "LI").forEach((li, i) => li.prepend(list.tagName === "OL" ? `${i + 1}. ` : "- "));
        }
        return `${n.title || "Untitled"}\n\n${to_plain(body.innerHTML)}\n`;
    }).join(notes_line);
}

async function notes_file(notes: Note[], format: ExportFormat) {
    if (format === "docx") return (await import("./note_docx.ts")).docx_blob(notes);
    return format === "txt" ? new Blob([notes_text(notes)], {type: "text/plain"}) : new Blob([export_text(notes)], {type: "application/json"});
}

function save_file(file: Blob, file_name: string) {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file_name;
    link.click();
    URL.revokeObjectURL(url);
}

export async function download_notes(notes: Note[], format: ExportFormat, name: string) {
    const parts = format === "json" ? export_parts(notes) : [];
    if (parts.length > 1) {
        parts.forEach((text, i) => save_file(new Blob([text], {type: "application/json"}), `${name}-part-${i + 1}.json`));
        return;
    }
    save_file(await notes_file(notes, format), `${name}.${format}`);
}

// reads a chosen file; the backend checks each note
export function read_export(text: string): {notes: unknown[]} | {problem: string} {
    if (text.length > file_max) return {problem: "This file is too large (10 MB max)"};
    try {
        const notes: unknown = (JSON.parse(text) as {notes?: unknown} | null)?.notes;
        if (Array.isArray(notes)) return notes.length ? {notes} : {problem: "The file has no notes"};
    }
    catch {
        // not JSON: same message as JSON without notes
    }
    return {problem: "This is not a Quick Notes export file"};
}

// Notepad can save UTF-8, UTF-16 or the older Windows letters
function decode(bytes: Uint8Array) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
    if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
    try {
        return new TextDecoder("utf-8", {fatal: true}).decode(bytes);
    }
    catch {
        return new TextDecoder("windows-1252").decode(bytes);
    }
}

// a title needs a letter and at most 200 characters, like one typed in the editor
const fit_title = (...choices: string[]) => [...(choices.find((c) => /\p{L}/u.test(c)) ?? "Imported note").trim()].slice(0, 200).join("");

// a short first line is the heading, so it becomes the title ("# Plan" too); otherwise the file's name does
export function read_text(text: string, file_title: string) {
    return text.replace(/\r\n?/g, "\n").split(notes_line).filter((part) => part.trim()).map((part) => {
        const all = part.trim();
        const [first, ...rest] = all.split("\n");
        const heading = first.replace(/^#+ /, "").trim();
        const body = rest.join("\n").replace(/^\s*\n/, "");
        // a line with an empty one under it is a heading at any length a title can have
        const is_heading = has_words(body) && /\p{L}/u.test(heading)
            && (rest[0].trim() === "" ? [...heading].length <= 200 : [...heading].length <= 80 && !/[.,;]$/.test(heading));
        return {title: fit_title(is_heading ? heading : "", file_title), content: plain_to_html(is_heading ? body : all)};
    });
}

export const import_types = ".docx,.txt,.json";

export async function read_notes_file(file: File): Promise<{notes: unknown[]} | {problem: string}> {
    if (file.size > file_max) return {problem: "This file is too large (10 MB max)"};
    const [, name, type] = /^(.*?)(?:\.([^.]*))?$/s.exec(file.name) ?? [];
    const kind = type?.toLowerCase();
    if (kind === "doc") return {problem: "This is an older Word file. Open it in Word, save it as .docx, and import that"};
    if (!kind || !import_types.split(",").includes(`.${kind}`)) return {problem: "Only Word (.docx), text (.txt) and JSON (.json) files can be imported"};
    const empty = {problem: "This file is empty"};
    if (!file.size) return empty;
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (kind === "json") return read_export(decode(bytes));
    if (kind === "txt") {
        const text = decode(bytes);
        if (text.includes("\0")) return {problem: "This is not a text file"};
        const notes = read_text(text, name);
        return notes.length ? {notes} : empty;
    }
    const {read_docx} = await import("./docx_read.ts");
    try {
        const notes = read_docx(bytes, name).map((n) => ({...n, title: fit_title(n.title, name)}));
        return notes.length ? {notes} : empty;
    }
    catch {
        return {problem: "This Word file could not be read. It may be damaged or have a password"};
    }
}

const count = (n: number) => `${n} ${n === 1 ? "note" : "notes"}`;

// e.g. "3 notes imported. 2 notes skipped: note 2 (Already in your notes), note 5 (...)"
export function import_message({imported, skipped}: ImportResult) {
    const done = `${count(imported)} imported.`;
    if (!skipped.length) return done;
    const shown = skipped.slice(0, 3).map((s) => `note ${s.note} (${s.reason})`).join(", ");
    return `${done} ${count(skipped.length)} skipped: ${shown}${skipped.length > 3 ? " and more" : ""}.`;
}
