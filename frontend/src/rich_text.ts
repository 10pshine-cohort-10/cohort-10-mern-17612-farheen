// Notes are stored as plain text (old notes) or as a small allowlisted HTML (formatted notes).
// String based on purpose, so it runs the same in the browser and in the node tests.

// a color from the color picker, kept in the class like the named ones: "x1a2b3c" is #1a2b3c
export type AnyColor = `x${string}`;
const any_color = "x[0-9a-f]{6}";
export const color_hex = (value: string) => (new RegExp(`^${any_color}$`).test(value) ? `#${value.slice(1)}` : "");

export const highlight_colors = ["yellow", "orange", "pink", "purple", "blue", "teal", "green", "gray"] as const;
export type HighlightColor = typeof highlight_colors[number] | AnyColor;

// text sizes, fonts and colors are stored as classes on a span ("fs-large", "ff-arial", "tc-blue"), never as inline styles;
// small, large and huge are the names older notes use for 13, 18 and 28
export const font_sizes = [
    {value: "10", px: 10}, {value: "11", px: 11}, {value: "12", px: 12}, {value: "small", px: 13}, {value: "", px: 14},
    {value: "16", px: 16}, {value: "large", px: 18}, {value: "20", px: 20}, {value: "24", px: 24}, {value: "huge", px: 28},
    {value: "32", px: 32}, {value: "36", px: 36}, {value: "48", px: 48},
] as const;
export type FontSize = typeof font_sizes[number]["value"];
export const text_fonts = [
    {value: "", label: "Default font"}, {value: "arial", label: "Arial"}, {value: "calibri", label: "Calibri"},
    {value: "cambria", label: "Cambria"}, {value: "comic", label: "Comic Sans MS"}, {value: "courier", label: "Courier New"},
    {value: "georgia", label: "Georgia"}, {value: "tahoma", label: "Tahoma"}, {value: "times", label: "Times New Roman"},
    {value: "trebuchet", label: "Trebuchet MS"}, {value: "verdana", label: "Verdana"},
] as const;
export type TextFont = typeof text_fonts[number]["value"];
export const text_colors = ["red", "orange", "brown", "green", "teal", "blue", "navy", "purple", "pink", "gray"] as const;
export type TextColor = typeof text_colors[number] | AnyColor;
const span_class = new RegExp(`^(fs-(${font_sizes.map((s) => s.value).filter(Boolean).join("|")})|ff-(${text_fonts.map((f) => f.value).filter(Boolean).join("|")})|tc-(${text_colors.join("|")}|${any_color}))$`);

const mark_class = new RegExp(`class\\s*=\\s*["']?hl-(${highlight_colors.join("|")}|${any_color})\\b`);
// the only inline style we write; it is made from the checked class, never copied from the input
const style_of = (prefix: "hl" | "tc", value = "") => (color_hex(value) ? ` style="--${prefix}:${color_hex(value)}"` : "");

const allowed = new Set(["b", "strong", "i", "em", "u", "s", "strike", "ul", "ol", "li", "h3", "mark", "p", "div", "br",
    "blockquote", "pre", "code", "hr", "span"]);
const empty_tags = new Set(["br", "hr"]); // never closed
const tag_re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^<>]*)>/g;
const entity_re = /&(?!(?:amp|lt|gt|quot|#39|nbsp|#\d+|#x[0-9a-fA-F]+);)/g;

const escape_text = (s: string) => s.replace(entity_re, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// keeps only allowlisted tags with no attributes (mark keeps one of our highlight classes), escapes the rest
export function sanitize(input: string): string {
    // the editor uses zero-width spaces to hold the cursor in an empty highlight; they are not content
    const html = input.replace(/\u200B/g, "");
    let out = "";
    let last = 0;
    for (const m of html.matchAll(tag_re)) {
        out += escape_text(html.slice(last, m.index));
        last = m.index + m[0].length;
        const [, close, raw_name, attrs] = m;
        const name = raw_name.toLowerCase();
        if (!allowed.has(name)) continue;
        if (close) {
            if (!empty_tags.has(name)) out += `</${name}>`;
            continue;
        }
        if (name === "mark") {
            const color = mark_class.exec(attrs)?.[1] ?? "yellow";
            out += `<mark class="hl-${color}"${style_of("hl", color)}>`;
        }
        else if (name === "span") {
            // only our own size and color classes survive
            const classes = (/class\s*=\s*["']([^"']*)["']/.exec(attrs)?.[1] ?? "").split(/\s+/).filter((c) => span_class.test(c));
            const picked = classes.find((c) => c.startsWith("tc-x"))?.slice(3);
            out += classes.length ? `<span class="${classes.join(" ")}"${style_of("tc", picked)}>` : "<span>";
        }
        else {
            out += `<${name}>`;
        }
    }
    // an empty highlight, size or color (cursor placed, nothing typed) is dropped
    return (out + escape_text(html.slice(last))).replace(/<(mark|span)( class="[a-z0-9 -]*")?( style="[^"]*")?><\/\1>/g, "");
}

// written by the editor when every tag is one we write; anything else shows as plain text.
// The editor escapes & < > even in a note with no formatting ("a &amp; b"), so those codes count too.
export function is_rich(content = ""): boolean {
    const tags = [...content.matchAll(tag_re)];
    return (tags.length > 0 || /&(amp|lt|gt|nbsp);/.test(content)) && tags.every((m) => allowed.has(m[2].toLowerCase()));
}

// number codes first, so "&amp;#32;" stays the text "&#32;"
const decode = (s: string) => s.replace(/&#(?:(\d+)|x([0-9a-f]+));/gi, (m, dec?: string, hex?: string) => {
    const code = dec ? Number(dec) : Number.parseInt(hex ?? "", 16);
    return code <= 0x10FFFF ? String.fromCodePoint(code) : m;
}).replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&amp;/g, "&");

// text for card previews and the empty check
export function to_plain(content = ""): string {
    if (!is_rich(content)) return content;
    const text = content
        // text followed straight by a new block ("line<div>next") is still two lines
        .replace(/(<\/(?:b|strong|i|em|u|s|strike|mark|span|code)>|[^>\n])<(div|p|h3|blockquote|pre|ul|ol)\b/gi, "$1\n<$2")
        .replace(/<(br|hr)\s*\/?>/gi, "\n")
        .replace(/<\/(p|div|li|h3|blockquote|pre)>/gi, "\n")
        .replace(tag_re, "");
    return decode(text).replace(/\n{3,}/g, "\n\n").trim();
}

export const has_words = (content: string) => /[\p{L}\p{N}]/u.test(content.replace(/<[^<>]*>|&(amp|lt|gt);/g, ""));

// the editor keeps an empty line under a last code block to type on; unused, it is not part of the note
export const drop_spare_line = (html: string) => html.replace(/<\/pre>(<div><br><\/div>)+$/, "</pre>");

// an old plain note opened in the editor: keep its text and line breaks
export function plain_to_html(text: string): string {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
}

// a note's text as HTML that is safe to show or edit
export const to_html = (content = "") => (is_rich(content) ? sanitize(content) : plain_to_html(content));
export const note_body = (content = "") => new DOMParser().parseFromString(to_html(content), "text/html").body;

export type FormatAction =
    | "bold" | "italic" | "underline" | "strike" | "bullet" | "numbered" | "heading" | "highlight" | "clear"
    | "quote" | "code" | "divider" | "undo" | "redo";

// execCommand names for the actions the browser can do itself
export const exec_commands: Partial<Record<FormatAction, string>> = {
    bold: "bold",
    italic: "italic",
    underline: "underline",
    strike: "strikeThrough",
    bullet: "insertUnorderedList",
    numbered: "insertOrderedList",
};

export const action_labels: Record<FormatAction, string> = {
    bold: "Bold",
    italic: "Italic",
    underline: "Underline",
    strike: "Strikethrough",
    bullet: "Bullet list",
    numbered: "Numbered list",
    heading: "Heading",
    highlight: "Highlight",
    clear: "Clear formatting",
    quote: "Quote",
    code: "Code block",
    divider: "Divider line",
    undo: "Undo",
    redo: "Redo",
};

// actions that do something once instead of switching a format on or off (no pressed state)
export const one_shot: FormatAction[] = ["clear", "divider", "undo", "redo"];

// which actions are on for a selection, from the tags around it (innermost first) and the browser's command state
export function active_formats(tags_around: string[], command_on: (command: string) => boolean): Set<FormatAction> {
    const on = new Set<FormatAction>();
    for (const [action, command] of Object.entries(exec_commands) as [FormatAction, string][]) {
        if (command_on(command)) on.add(action);
    }
    const tags = tags_around.map((t) => t.toLowerCase());
    if (tags.includes("h3")) on.add("heading");
    if (tags.includes("mark")) on.add("highlight");
    if (tags.includes("u")) on.add("underline");
    if (tags.includes("s") || tags.includes("strike")) on.add("strike");
    if (tags.includes("blockquote")) on.add("quote");
    if (tags.includes("pre")) on.add("code");
    return on;
}

// what the editor can do to the selection; the Editor gives the DOM version, tests give a fake
export type FormatContext = {
    exec: (command: string, value?: string) => void;
    in_tag: (tag: string) => boolean;
    wrap_mark: (color: HighlightColor) => void;
    unwrap_mark: () => void;
    clear: () => void;
};

export function run_action(action: FormatAction, ctx: FormatContext, color: HighlightColor = "yellow") {
    const command = exec_commands[action];
    if (command) return ctx.exec(command);
    if (action === "heading") return ctx.exec("formatBlock", ctx.in_tag("h3") ? "p" : "h3");
    if (action === "highlight") return ctx.in_tag("mark") ? ctx.unwrap_mark() : ctx.wrap_mark(color);
    if (action === "quote") return ctx.exec("formatBlock", ctx.in_tag("blockquote") ? "p" : "blockquote");
    if (action === "code") return ctx.exec("formatBlock", ctx.in_tag("pre") ? "p" : "pre");
    if (action === "divider") return ctx.exec("insertHorizontalRule");
    if (action === "undo" || action === "redo") return ctx.exec(action);
    ctx.clear();
}
