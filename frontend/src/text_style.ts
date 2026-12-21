// highlight, text size, font and text color on the editor's selection, each kept as a class: "hl-pink", "fs-large", "tc-blue"
import {color_hex} from "./rich_text.ts";

export type StylePrefix = "hl-" | "fs-" | "ff-" | "tc-";

const class_of = (el: Element, prefix: StylePrefix) => [...el.classList].find((c) => c.startsWith(prefix));

// nearest element around the node, inside the editor box, that has this kind of style
export function styled_by(box: HTMLElement | null, node: Node | null, prefix: StylePrefix): HTMLElement | null {
    if (!box?.contains(node)) return null;
    for (let n = node; n && n !== box; n = n.parentNode) {
        if (n instanceof HTMLElement && class_of(n, prefix)) return n;
    }
    return null;
}

export const style_value = (el: HTMLElement | null, prefix: StylePrefix) => (el && class_of(el, prefix)?.slice(prefix.length)) ?? "";

function put_style(el: HTMLElement, prefix: StylePrefix, value: string) {
    el.className = prefix + value;
    el.removeAttribute("style");
    if (color_hex(value)) el.style.setProperty(`--${prefix.slice(0, 2)}`, color_hex(value));
}

function new_style(prefix: StylePrefix, value: string) {
    const el = document.createElement(prefix === "hl-" ? "mark" : "span");
    put_style(el, prefix, value);
    return el;
}

function texts_in(root: Node) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
    while (walker.nextNode()) texts.push(walker.currentNode as Text);
    return texts;
}

function wrap(text: Text, prefix: StylePrefix, value: string) {
    const el = new_style(prefix, value);
    const before = text.previousSibling;
    // join the same style right before it instead of starting a second one
    if (before instanceof HTMLElement && before.tagName === el.tagName && before.className === el.className) return before.append(text);
    text.replaceWith(el);
    el.append(text);
}

function unstyle(el: HTMLElement, prefix: StylePrefix) {
    el.classList.remove(class_of(el, prefix) ?? "");
    el.style.removeProperty(`--${prefix.slice(0, 2)}`);
    if (!el.classList.length) el.replaceWith(...el.childNodes);
}

// the text nodes in the range, cut so that they hold only the selected text
function cut_texts(box: HTMLElement, range: Range) {
    const {startContainer: start, startOffset, endContainer: end, endOffset} = range;
    if (end instanceof Text && endOffset < end.length) end.splitText(endOffset);
    if (start instanceof Text && startOffset > 0) range.setStartBefore(start.splitText(startOffset));
    return texts_in(box).filter((t) => t.length > 0 && range.intersectsNode(t) && !/^[UO]L$/.test(t.parentElement?.tagName ?? ""));
}

function restyle(box: HTMLElement, picked: Text[], prefix: StylePrefix, value: string) {
    for (const text of picked) {
        // an older style around the text stays only on the text that is not picked
        for (let old = styled_by(box, text, prefix); old; old = styled_by(box, text, prefix)) {
            const el = old;
            texts_in(el).filter((t) => !picked.includes(t) && styled_by(box, t, prefix) === el).forEach((t) => wrap(t, prefix, style_value(el, prefix)));
            unstyle(el, prefix);
        }
    }
    if (value) picked.forEach((t) => wrap(t, prefix, value));
}

// is there no text between the cursor and the end of the element?
function at_end(el: HTMLElement, sel: Selection) {
    const rest = document.createRange();
    rest.setStart(sel.anchorNode ?? el, sel.anchorOffset);
    rest.setEnd(el, el.childNodes.length);
    return rest.toString().replace(/\u200B/g, "") === "";
}

// takes one kind of style off at the cursor, from every wrapper of that kind around it
function clear_at_cursor(box: HTMLElement, sel: Selection, prefix: StylePrefix) {
    const all: HTMLElement[] = [];
    for (let el = styled_by(box, sel.anchorNode, prefix); el; el = styled_by(box, el.parentNode, prefix)) all.push(el);
    const outer = all.at(-1);
    if (outer && prefix !== "hl-" && at_end(outer, sel)) {
        // just after big or colored text: keep it, and type on after it in the normal style,
        // with the other styles around the cursor (a font inside a size stays)
        const holder = document.createTextNode("\u200B");
        let held: Node = holder;
        const start = sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode?.parentElement;
        for (let n = start; n && n !== outer.parentElement; n = n.parentElement) {
            const copy = n.cloneNode(false) as HTMLElement;
            const own = class_of(copy, prefix);
            if (own) copy.classList.remove(own);
            copy.style.removeProperty(`--${prefix.slice(0, 2)}`);
            if (/^(SPAN|MARK)$/.test(copy.tagName) && !copy.classList.length) continue;
            copy.append(held);
            held = copy;
        }
        outer.after(held);
        sel.collapse(holder, 1);
        return;
    }
    const {anchorNode, anchorOffset} = sel;
    all.forEach((el) => unstyle(el, prefix));
    sel.collapse(anchorNode, anchorOffset);
}

// styles exactly the selected text, or takes the style off when value is "".
// Each piece of text is wrapped by itself, so lines, lists and headings are never split.
export function set_style(box: HTMLElement | null, prefix: StylePrefix, value: string) {
    const sel = window.getSelection();
    if (!box || !sel?.rangeCount || !box.contains(sel.anchorNode)) return;
    const range = sel.getRangeAt(0);

    if (sel.isCollapsed) {
        const around = styled_by(box, sel.anchorNode, prefix);
        if (!value) clear_at_cursor(box, sel, prefix);
        else if (around && prefix === "hl-") {
            put_style(around, prefix, value);
        }
        else {
            // typing goes into a new style; a zero-width space holds the cursor there, sanitize drops it on save
            const holder = document.createTextNode("\u200B");
            const el = new_style(prefix, value);
            el.append(holder);
            range.insertNode(el);
            sel.collapse(holder, 1);
        }
        return;
    }

    const picked = cut_texts(box, range);
    if (!picked.length) return;
    // a highlight goes around the text color, not inside it, or the color would be lost under it
    const inks = prefix === "hl-" && value ? picked.map((t) => style_value(styled_by(box, t, "tc-"), "tc-")) : [];
    restyle(box, picked, prefix, value);
    inks.forEach((ink, i) => { if (ink) restyle(box, [picked[i]], "tc-", ink); });
    const last = picked[picked.length - 1];
    sel.setBaseAndExtent(picked[0], 0, last, last.length);
}
