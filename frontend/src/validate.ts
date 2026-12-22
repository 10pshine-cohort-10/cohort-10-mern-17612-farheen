// each check returns an error message, or "" when the value is fine. Same limits as the backend.

export const name_max = 20;
export const email_max = 150;
// too long is shown while typing, before the field is left
export const too_long = (v: string, max: number) => [...v.trim()].length > max;

export const check_name = (v: string) => {
    const t = v.trim();
    if (!t) return "Name is required";
    if ([...t].length < 2 || too_long(t, name_max)) return `Name needs 2 to ${name_max} characters`;
    // letters from any language (Urdu, Arabic, ...), spaces, ' . -
    if (!/^[\p{L}\p{M}' .-]+$/u.test(t)) return "Name can only have letters, spaces and ' . -";
    if (!/\p{L}/u.test(t)) return "Name needs letters";
    return "";
};

// strict = false for log in: accounts made under the older, looser rule must still be able to sign in
export const check_email = (v: string, strict = true) => {
    const t = v.trim();
    if (!t) return "Email is required";
    if (too_long(t, email_max)) return `Email is too long (${email_max} characters max)`;
    if (strict && !/^(?=.{6,150}$)[a-z0-9][a-z0-9._%+'-]*@[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/i.test(t)) return "Enter a valid email, like name@example.com";
    return "";
};

// same strong password rules as the backend (backend/services/auth.js), short names for the live hint
const pass_rules: [(p: string) => boolean, string][] = [
    [(p) => p.length >= 8, "8+ characters"],
    [(p) => /\p{Lu}/u.test(p), "uppercase"],
    [(p) => /\p{Ll}/u.test(p), "lowercase"],
    [(p) => /\p{Nd}/u.test(p), "number"],
    [(p) => /[^\p{L}\p{N}\s]/u.test(p), "symbol"],
];

const strength_names = ["Too weak", "Weak", "Almost there", "Strong"];

// live strength while typing: level 0-3 for the bar, and what is still missing
export const pass_strength = (v: string) => {
    const missing = pass_rules.filter(([ok]) => !ok(v)).map(([, rule]) => rule);
    const met = pass_rules.length - missing.length;
    const level = met === 5 ? 3 : met === 4 ? 2 : met === 3 ? 1 : 0;
    return {level, name: strength_names[level], missing};
};

export const check_pass = (v: string) => {
    if (!v) return "Password is required";
    // bcrypt on the backend only reads 72 bytes, and Urdu letters or emoji take 2-4 bytes each
    if (new TextEncoder().encode(v).length > 72) return "Password is too long (72 bytes max)";
    const {name, missing} = pass_strength(v);
    return missing.length ? `${name} · needs ${missing.join(", ")}` : "";
};

export const check_confirm = (pass: string, confirm: string) => {
    if (!confirm) return "Please retype your password";
    return confirm === pass ? "" : "Passwords do not match";
};

export const check_filled = (label: string) => (v: string) => (v ? "" : `${label} is required`);

// same limit as the backend (models/note.ts, services/notes.js); counted in characters, so an emoji is 1
export const title_max = 200;

// cuts typed or pasted text at the limit
export const clip_title = (v: string) => ([...v].length > title_max ? [...v].slice(0, title_max).join("") : v);

// counter under the title, e.g. "45/200"; full turns it to the error color
export const title_count = (v: string) => {
    const n = [...v].length;
    return {text: `${n}/${title_max}`, full: n >= title_max};
};

// a note needs text in its body, a title alone is not enough (same rule as body_problem in the backend)
export const check_body = (text: string) => {
    if (!text.replace(/\u200B/g, "").trim()) return "Write something in the note body";
    return /[\p{L}\p{N}]/u.test(text) ? "" : "Write some words in the note body, not only symbols or emojis";
};

// code that could run in a page; same rule as the backend (services/notes.js)
const code_tags = /^<[\s/]*(script|iframe|object|embed|svg|img|link|style|meta)\b/i;
const code_attrs = /\son\w+\s*=|javascript:/i;
const real_tags = /<\/?[a-z][^>]*/gi; // a letter right after <, so "a < b; once = 1" is just text
const has_script = (s: string) => (s.match(/<[^<>]*/g) ?? []).some((tag) => code_tags.test(tag))
    || (s.match(real_tags) ?? []).some((tag) => code_attrs.test(tag));

export const check_note = (title: string, content: string) => {
    if (!title.trim() && !content.trim()) return "Write a title or some text first";
    if ([...title.trim()].length > title_max) return `Title is too long (${title_max} characters max)`;
    // numbers, symbols or emojis alone are not a title; it needs a letter (any language)
    if (title.trim() && !/\p{L}/u.test(title)) return "Title needs some text, not only numbers, symbols or emojis";
    if ([...content].length > 20000) return "Note is too long (20000 characters max)";
    if (has_script(title) || has_script(content)) return "Scripts are not allowed in a note";
    return "";
};
