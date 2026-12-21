// reads a Word file into notes; loaded only when someone imports one.
// Kept: text, headings, lists, quotes, code, bold/italic/underline/strike, colors, sizes and the fonts we have.
// Pictures are left out, and a table row becomes one line.
import {strFromU8, unzipSync} from "fflate";
import {font_sizes, has_words, sanitize, text_fonts} from "./rich_text.ts";

export type ReadNote = {title: string; content: string};

const part_max = 50 * 1024 * 1024; // unzipped; a small harmful zip can hold a huge file
const wanted = new Set(["word/document.xml", "word/styles.xml", "word/numbering.xml", "docProps/core.xml"]);

const kids = (el: Element | undefined, name: string) => [...(el?.children ?? [])].filter((c) => c.localName === name);
const kid = (el: Element | undefined, ...path: string[]) => path.reduce<Element | undefined>((at, name) => kids(at, name)[0], el);
// Word's attributes have a prefix ("w:val")
const attr = (el: Element | undefined, name: string) => [...(el?.attributes ?? [])].find((a) => a.localName === name)?.value;
const is_on = (el: Element | undefined) => !!el && !/^(0|false|off|none)$/.test(attr(el, "val") ?? "");
const escape_text = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const hex = (v: string | undefined) => (/^[0-9a-f]{6}$/i.test(v ?? "") ? `x${v?.toLowerCase()}` : "");

// Word's named highlights as ours
const highlights: Record<string, string> = {
    yellow: "yellow", darkYellow: "x808000", green: "green", darkGreen: "x008000", cyan: "teal", darkCyan: "x008080", blue: "x0000ff",
    darkBlue: "x000080", magenta: "pink", darkMagenta: "purple", red: "xff0000", darkRed: "x800000", lightGray: "gray", darkGray: "x808080", black: "x000000",
};

function run_classes(props: Element | undefined) {
    const classes: string[] = [];
    const font = attr(kid(props, "rFonts"), "ascii")?.toLowerCase();
    const known = text_fonts.find((f) => f.value && f.label.toLowerCase() === font);
    if (known) classes.push(`ff-${known.value}`);
    const half_points = Number(attr(kid(props, "sz"), "val"));
    if (half_points > 0) {
        const px = half_points / 1.5;
        const near = [...font_sizes].sort((a, b) => Math.abs(a.px - px) - Math.abs(b.px - px))[0];
        if (near.value) classes.push(`fs-${near.value}`);
    }
    const color = hex(attr(kid(props, "color"), "val"));
    // black is the normal text color, and plain white could not be read on a note
    if (color && color !== "x000000" && color !== "xffffff") classes.push(`tc-${color}`);
    return classes;
}

function run_html(run: Element, in_heading: boolean) {
    const text = [...run.children].map((c) => {
        if (c.localName === "t") return escape_text(c.textContent ?? "");
        if (c.localName === "tab") return " ";
        if (c.localName === "noBreakHyphen") return "-";
        return c.localName === "br" || c.localName === "cr" ? "<br>" : "";
    }).join("");
    if (!text) return "";
    const props = kid(run, "rPr");
    let html = text;
    if (is_on(kid(props, "b")) && !in_heading) html = `<b>${html}</b>`;
    if (is_on(kid(props, "i"))) html = `<i>${html}</i>`;
    if (is_on(kid(props, "u"))) html = `<u>${html}</u>`;
    if (is_on(kid(props, "strike"))) html = `<s>${html}</s>`;
    for (const c of run_classes(props)) if (!in_heading || !c.startsWith("fs-")) html = `<span class="${c}">${html}</span>`;
    const mark = highlights[attr(kid(props, "highlight"), "val") ?? ""] ?? hex(attr(kid(props, "shd"), "fill"));
    return mark && mark !== "xffffff" ? `<mark class="hl-${mark}">${html}</mark>` : html;
}

// the runs of a paragraph, also those inside links and accepted changes; deleted text is not ours to bring back
const inline_html = (el: Element, in_heading = false): string => [...el.children].map((c) => {
    if (c.localName === "r") return run_html(c, in_heading);
    return /^(pPr|del|moveFrom)$/.test(c.localName) ? "" : inline_html(c, in_heading);
}).join("");

const text_of = (el: Element) => [...el.getElementsByTagName("*")].filter((e) => e.localName === "t").map((e) => e.textContent).join("").trim();

// many people make a heading by hand: a short line that is all bold, or all 14 points and larger
function looks_like_heading(p: Element) {
    const runs = [...p.getElementsByTagName("*")].filter((e) => e.localName === "r" && text_of(e));
    return runs.length > 0 && text_of(p).length <= 80
        && runs.every((r) => is_on(kid(r, "rPr", "b")) || Number(attr(kid(r, "rPr", "sz"), "val")) >= 28);
}

type List = {key: string; tag: "ul" | "ol"; level: number};

// opens and closes <ul>/<ol> as list lines come and go
class Body {
    html = "";
    private open: List[] = [];

    private close(depth: number) {
        while (this.open.length > depth) this.html += `</li></${this.open.pop()?.tag}>`;
    }

    line(html: string) {
        this.close(0);
        this.html += html;
    }

    item(list: List, html: string) {
        this.close(list.level + 1);
        const same = this.open[list.level]?.key === list.key;
        if (same) this.html += "</li><li>";
        else this.close(list.level);
        while (this.open.length <= list.level) {
            this.html += `<${list.tag}><li>`;
            this.open.push(list);
        }
        this.html += html;
    }

    take() {
        this.close(0);
        const html = sanitize(this.html);
        this.html = "";
        return html;
    }
}

export function read_docx(bytes: Uint8Array, file_title: string): ReadNote[] {
    const files = unzipSync(bytes, {filter: (f) => {
        if (wanted.has(f.name) && f.originalSize > part_max) throw new Error("too large");
        return wanted.has(f.name);
    }});
    const xml = (name: string) => (files[name] ? new DOMParser().parseFromString(strFromU8(files[name]), "application/xml").documentElement : undefined);
    const body = kid(xml("word/document.xml"), "body");
    if (!body) throw new Error("not a Word document");

    // style names stay English in every language of Word; the ids do not
    const styles = new Map(kids(xml("word/styles.xml"), "style").map((s) => [attr(s, "styleId") ?? "", attr(kid(s, "name"), "val")?.toLowerCase() ?? ""]));
    const numbering = xml("word/numbering.xml");
    const list_of = (props: Element | undefined, style: string): List | undefined => {
        const num = kid(props, "numPr");
        const id = attr(kid(num, "numId"), "val") ?? "";
        const level = Math.min(Math.max(Number(attr(kid(num, "ilvl"), "val") ?? 0) || 0, 0), 8);
        if (!id && /^list (bullet|number)/.test(style)) return {key: style, tag: style.startsWith("list b") ? "ul" : "ol", level: 0};
        if (!id || id === "0") return undefined;
        const abstract = attr(kid(kids(numbering, "num").find((n) => attr(n, "numId") === id), "abstractNumId"), "val");
        const levels = kids(kids(numbering, "abstractNum").find((n) => attr(n, "abstractNumId") === abstract), "lvl");
        const format = attr(kid(levels.find((l) => attr(l, "ilvl") === String(level)), "numFmt"), "val");
        return {key: id, tag: format === "bullet" ? "ul" : "ol", level};
    };

    // our own exports hold one or more notes, each starting with a Heading 1; any other file is one note
    const ours = kids(xml("docProps/core.xml"), "creator")[0]?.textContent === "Quick Notes";
    const notes: ReadNote[] = [];
    const out = new Body();
    let title = "";
    let started = false;

    const add_block = (p: Element, props: Element | undefined, style: string, heading: boolean) => {
        const html = inline_html(p, heading);
        if (html) started = true;
        const list = list_of(props, style);
        const border = kid(props, "pBdr");
        if (list && html) return out.item(list, html);
        if (heading && html) return out.line(`<h3>${html}</h3>`);
        if (!html && kid(border, "bottom")) return out.line("<hr>");
        if (ours && kid(border, "left")) return out.line(`<blockquote>${html}</blockquote>`);
        if (ours && kid(props, "shd")) return out.line(`<pre>${html}</pre>`);
        out.line(`<div>${html || "<br>"}</div>`);
    };
    const paragraph = (p: Element) => {
        const props = kid(p, "pPr");
        const style = styles.get(attr(kid(props, "pStyle"), "val") ?? "") ?? "";
        const heading = /^(title|subtitle|heading \d)$/.test(style);
        const words = text_of(p);
        // the heading at the top is the title and leaves the text; one further down is the title too, but also stays in its place
        const at_top = ours ? style === "heading 1" : !started && !!words && (heading || looks_like_heading(p));
        if (at_top) {
            if (started) notes.push({title, content: out.take()});
            started = true;
            title = words;
            return;
        }
        if (heading && !title) title = words;
        add_block(p, props, style, heading);
    };
    const walk = (el: Element) => {
        for (const c of el.children) {
            if (c.localName === "p") paragraph(c);
            else if (c.localName === "tr") {
                started = true;
                out.line(`<div>${kids(c, "tc").map((cell) => kids(cell, "p").map((p) => inline_html(p)).join(" ")).join(" | ")}</div>`);
            }
            else if (!/^(sectPr|del|moveFrom)$/.test(c.localName)) walk(c);
        }
    };
    walk(body);
    notes.push({title, content: out.take()});
    // a file with only a title still has that text as its note; one with nothing at all gives no note
    return notes.map((n) => ({title: n.title || file_title, content: has_words(n.content) ? n.content : escape_text(n.title)})).filter((n) => n.content);
}
