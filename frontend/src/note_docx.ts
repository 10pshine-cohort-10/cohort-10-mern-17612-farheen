// notes as a real Word document; loaded only when someone exports one, since the docx library is large
import {BorderStyle, Document, HeadingLevel, LevelFormat, Packer, Paragraph, ShadingType, TextRun,
    type IParagraphOptions, type IRunOptions} from "docx";
import type {Note} from "./api";
import {color_hex, font_sizes, note_body, text_fonts} from "./rich_text.ts";

type Look = Partial<IRunOptions>;
type Block = Omit<Partial<IParagraphOptions>, "children" | "text">;
type Piece = {text: string; look: Look} | "br";

// Word measures text in half points and indents in twentieths of a point
const class_looks: Record<string, Look> = Object.fromEntries([
    ...font_sizes.map((s) => [`fs-${s.value}`, {size: Math.round(s.px * 1.5)}]),
    ...text_fonts.map((f) => [`ff-${f.value}`, {font: f.label}]),
]);
const tag_looks: Record<string, Look> = {
    B: {bold: true}, STRONG: {bold: true}, I: {italics: true}, EM: {italics: true}, U: {underline: {}},
    S: {strike: true}, STRIKE: {strike: true}, CODE: {font: "Consolas"}, PRE: {font: "Consolas"},
};
const block_tags = new Set(["P", "DIV", "H3", "LI", "BLOCKQUOTE", "PRE", "UL", "OL"]);

// the color a class has in index.css, as Word writes it ("1D4ED8")
function css_color(name: string, property: "color" | "backgroundColor") {
    const picked = color_hex(name.slice(3));
    if (picked) return picked.slice(1);
    const probe = document.createElement("i");
    probe.className = name;
    document.body.append(probe);
    const rgb = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(getComputedStyle(probe)[property]);
    probe.remove();
    return rgb?.slice(1).map((n) => Number(n).toString(16).padStart(2, "0")).join("");
}

function look_of(el: Element): Look {
    let look = tag_looks[el.tagName] ?? {};
    for (const c of el.classList) {
        const color = class_looks[c] ? undefined : css_color(c, c.startsWith("hl-") ? "backgroundColor" : "color");
        if (class_looks[c]) look = {...look, ...class_looks[c]};
        else if (color && c.startsWith("tc-")) look = {...look, color};
        else if (color) look = {...look, shading: {type: ShadingType.CLEAR, fill: color}};
    }
    return look;
}

function block_of(el: Element, outer: Block, list: number): Block {
    if (el.tagName === "H3") return {...outer, heading: HeadingLevel.HEADING_2};
    if (el.tagName === "BLOCKQUOTE") return {...outer, indent: {left: 400}, border: {left: {style: BorderStyle.SINGLE, size: 12, space: 8, color: "7A4E2D"}}};
    if (el.tagName === "PRE") return {...outer, shading: {type: ShadingType.CLEAR, fill: "F1ECE4"}};
    if (el.tagName !== "LI") return outer;
    let level = -1;
    for (let up = el.parentElement; up; up = up.parentElement) if (up.tagName === "UL" || up.tagName === "OL") level++;
    level = Math.min(Math.max(level, 0), 8);
    // each numbered list has its own instance, so it starts at 1 again
    return el.parentElement?.tagName === "OL" ? {...outer, numbering: {reference: "numbers", level, instance: list}} : {...outer, bullet: {level}};
}

// characters that are not allowed in a Word file's XML
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "");
const right_to_left = (s: string) => /^[^\p{L}]*[\u0590-\u08FF]/u.test(s); // the first letter is Urdu, Arabic or Hebrew

function paragraph(pieces: Piece[], block: Block) {
    const rtl = right_to_left(pieces.map((p) => (p === "br" ? "" : p.text)).join(""));
    return new Paragraph({...block, bidirectional: rtl,
        children: pieces.map((p) => (p === "br" ? new TextRun({break: 1}) : new TextRun({...p.look, text: clean(p.text), rightToLeft: rtl})))});
}

let lists = 0;

function body_paragraphs(body: HTMLElement) {
    const done: Paragraph[] = [];
    let line: Piece[] = [];
    const end_line = (block: Block) => {
        if (!line.length) return;
        if (line[line.length - 1] === "br") line.pop(); // the last line break of a block is not a line of its own
        done.push(paragraph(line, block));
        line = [];
    };
    const walk = (node: Node, look: Look, block: Block, list: number) => {
        if (node instanceof Text) {
            // a code block keeps its line breaks as text
            node.data.split("\n").forEach((text, i) => {
                if (i) line.push("br");
                if (text) line.push({text, look});
            });
            return;
        }
        if (!(node instanceof HTMLElement)) return;
        if (node.tagName === "BR") return void line.push("br");
        if (node.tagName === "HR") {
            end_line(block);
            return void done.push(new Paragraph({thematicBreak: true}));
        }
        const is_block = block_tags.has(node.tagName);
        if (is_block) end_line(block);
        const own_list = node.tagName === "OL" ? ++lists : list;
        const own_block = block_of(node, block, own_list);
        const own_look = {...look, ...look_of(node)};
        node.childNodes.forEach((n) => walk(n, own_look, own_block, own_list));
        if (is_block) end_line(own_block);
    };
    body.childNodes.forEach((n) => walk(n, {}, {}, 0));
    end_line({});
    return done;
}

export function notes_document(notes: Note[]) {
    const children = notes.flatMap((n) => [
        paragraph([{text: n.title || "Untitled", look: {italics: n.title_italic ?? true, underline: n.title_underline ? {} : undefined}}],
            {heading: HeadingLevel.HEADING_1}),
        ...body_paragraphs(note_body(n.content)),
    ]);
    const levels = Array.from({length: 9}, (_, level) => ({level, format: LevelFormat.DECIMAL, text: `%${level + 1}.`,
        style: {paragraph: {indent: {left: 720 * (level + 1), hanging: 360}}}}));
    return new Document({
        creator: "Quick Notes", // docx_read.ts knows our own files by this
        styles: {default: {document: {run: {font: "Calibri", size: 22}, paragraph: {spacing: {after: 80}}},
            heading1: {run: {size: 36, bold: true, color: "7A4E2D"}, paragraph: {spacing: {before: 360, after: 160}}},
            heading2: {run: {size: 28, bold: true}, paragraph: {spacing: {before: 200, after: 80}}}}},
        numbering: {config: [{reference: "numbers", levels}]},
        sections: [{children}],
    });
}

export const docx_blob = (notes: Note[]) => Packer.toBlob(notes_document(notes));
