/** @jest-environment jsdom */
// colors on a real (simulated) selection, and the toolbar's color menus
import {act, fireEvent, render, screen} from "@testing-library/react";
import FormatToolbar from "../src/component/FormatToolbar.tsx";
import FlagButtons from "../src/component/FlagButtons.tsx";
import LabelPicker from "../src/component/LabelPicker.tsx";
import {sanitize} from "../src/rich_text.ts";
import {set_style, type StylePrefix} from "../src/text_style.ts";

const box = document.createElement("div");
document.body.append(box);

// "[" and "]" in the html are the ends of the selection
function select(html: string) {
    box.innerHTML = html;
    const find = (mark: string) => {
        const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            const text = walker.currentNode as Text;
            const at = text.data.indexOf(mark);
            if (at < 0) continue;
            text.deleteData(at, 1);
            return [text, at] as const;
        }
        throw new Error(`no ${mark}`);
    };
    const [start, from] = find("[");
    const [end, to] = find("]");
    window.getSelection()?.setBaseAndExtent(start, from, end, to);
}
const after = (html: string, ...style: [StylePrefix, string]) => { select(html); set_style(box, ...style); return sanitize(box.innerHTML); };

describe("highlight and color on the selection", () => {
    it("styles only the selected text", () => {
        expect(after("one [two] three", "hl-", "blue")).toBe('one <mark class="hl-blue">two</mark> three');
        expect(after("a[b]c", "tc-", "red")).toBe('a<span class="tc-red">b</span>c');
    });

    it("changes the color of part of a highlight, and keeps the rest", () => {
        expect(after('<mark class="hl-yellow">one [two] three</mark>', "hl-", "pink"))
            .toBe('<mark class="hl-yellow">one </mark><mark class="hl-pink">two</mark><mark class="hl-yellow"> three</mark>');
    });

    it("a new color replaces older ones inside the selection", () => {
        expect(after('[a <span class="tc-blue">b</span> c]', "tc-", "red")).toBe('<span class="tc-red">a b c</span>');
    });

    it("a highlight on colored text keeps the text color on top", () => {
        expect(after('<span class="tc-red">a[b]</span>', "hl-", "pink"))
            .toBe('<span class="tc-red">a</span><mark class="hl-pink"><span class="tc-red">b</span></mark>');
    });

    it("takes a style off the selected part only", () => {
        expect(after('<mark class="hl-green">one [two]</mark>', "hl-", "")).toBe('<mark class="hl-green">one </mark>two');
        expect(after("plain [text]", "hl-", "")).toBe("plain text");
    });

    it("never splits lines, lists or other formatting", () => {
        expect(after("<div>a[b</div><ul><li><b>c</b></li><li>d]e</li></ul>", "hl-", "teal"))
            .toBe('<div>a<mark class="hl-teal">b</mark></div><ul><li><b><mark class="hl-teal">c</mark></b></li><li><mark class="hl-teal">d</mark>e</li></ul>');
        expect(after('<span class="fs-large tc-blue">a[b]</span>', "tc-", "red"))
            .toBe('<span class="fs-large"><span class="tc-blue">a</span><span class="tc-red">b</span></span>');
    });

    it("with only a cursor: recolors or removes the highlight around it, or starts a color to type in", () => {
        expect(after('<mark class="hl-yellow">o[]ne</mark>', "hl-", "gray")).toBe('<mark class="hl-gray">one</mark>');
        expect(after('<mark class="hl-yellow">o[]ne</mark>', "hl-", "")).toBe("one");
        select("ab[]");
        set_style(box, "tc-", "navy");
        (window.getSelection()?.anchorNode as Text).appendData("new");
        expect(sanitize(box.innerHTML)).toBe('ab<span class="tc-navy">new</span>');
    });

    it("font and size are set together, and going back to normal after big text keeps that text big", () => {
        select("a [b]");
        set_style(box, "ff-", "georgia");
        set_style(box, "fs-", "24");
        expect(sanitize(box.innerHTML)).toBe('a <span class="ff-georgia"><span class="fs-24">b</span></span>');
        select('<span class="fs-24">big[]</span>');
        set_style(box, "fs-", "");
        (window.getSelection()?.anchorNode as Text).appendData(" normal");
        expect(sanitize(box.innerHTML)).toBe('<span class="fs-24">big</span> normal');
        expect(after('<span class="fs-24">b[]ig</span>', "fs-", "")).toBe("big");
    });

    it("going back to normal leaves every wrapper of that kind, and keeps the other styles", () => {
        const type_on = (html: string, prefix: StylePrefix) => {
            select(html);
            set_style(box, prefix, "");
            (window.getSelection()?.anchorNode as Text).appendData("new");
            return sanitize(box.innerHTML);
        };
        expect(type_on('<span class="tc-red">r<span class="tc-blue">b[]</span></span>', "tc-")).toBe('<span class="tc-red">r<span class="tc-blue">b</span></span>new');
        expect(type_on('<span class="fs-24"><span class="ff-georgia">big[]</span></span>', "fs-"))
            .toBe('<span class="fs-24"><span class="ff-georgia">big</span></span><span class="ff-georgia">new</span>');
        expect(after('<span class="tc-red">a<span class="tc-blue">b[]c</span></span>', "tc-", "")).toBe("abc");
    });

    it("takes any color, and replaces or removes it like the others", () => {
        const any = '<span class="tc-x1a2b3c" style="--tc:#1a2b3c">b</span>';
        expect(after("a[b]c", "tc-", "x1a2b3c")).toBe(`a${any}c`);
        expect(after(`<span class="tc-x1a2b3c" style="--tc:#1a2b3c">[b]</span>`, "tc-", "red")).toBe('<span class="tc-red">b</span>');
        expect(after('<mark class="hl-xffee00" style="--hl:#ffee00">o[]ne</mark>', "hl-", "pink")).toBe('<mark class="hl-pink">one</mark>');
        expect(after('<span class="tc-x1a2b3c fs-large" style="--tc:#1a2b3c">[b]</span>', "tc-", "")).toBe('<span class="fs-large">b</span>');
    });

    it("never lets another style through with a picked color", () => {
        expect(sanitize('<span class="tc-x1a2b3c" style="--tc:url(x);position:fixed">a</span>')).toBe('<span class="tc-x1a2b3c" style="--tc:#1a2b3c">a</span>');
        expect(sanitize('<span class="tc-xzzzzzz" style="color:red">a</span>')).toBe("<span>a</span>");
        expect(sanitize('<mark class="hl-x12345" style="--hl:red">a</mark>')).toBe('<mark class="hl-yellow">a</mark>');
        expect(sanitize('<span class="tc-x1a2b3c" style="--tc:#1a2b3c">\u200B</span>')).toBe("");
    });

    it("does nothing when the selection is outside the editor", () => {
        select("[a]");
        window.getSelection()?.collapse(document.body, 0);
        set_style(box, "hl-", "pink");
        expect(box.innerHTML).toBe("a");
    });
});

describe("while a save is going on", () => {
    it("an open color or label popup does nothing", () => {
        const note = {id: "n1", title: "T", content: "x", createdAt: "", updatedAt: ""};
        const on_color = jest.fn(), on_labels = jest.fn();
        const {rerender} = render(<FlagButtons note={note} onFlag={jest.fn()} onColor={on_color} />);
        fireEvent.click(screen.getByLabelText("Color: T"));
        rerender(<FlagButtons note={note} busy onFlag={jest.fn()} onColor={on_color} />);
        fireEvent.click(screen.getByLabelText("Coral color"));
        expect(on_color).not.toHaveBeenCalled();
        render(<LabelPicker id="n1" name="T" labels={[]} allLabels={[]} busy onChange={on_labels} />);
        const input = screen.getByLabelText("New label");
        fireEvent.change(input, {target: {value: "Work"}});
        fireEvent.keyDown(input, {key: "Enter"});
        expect(input).toHaveProperty("disabled", true);
        expect(on_labels).not.toHaveBeenCalled();
    });
});

describe("color menus", () => {
    const open = () => {
        const onColor = jest.fn();
        const onTextColor = jest.fn();
        render(<FormatToolbar active={new Set()} color="yellow" onAction={() => {}} onColor={onColor} onTextColor={onTextColor} />);
        return {onColor, onTextColor};
    };

    it("the arrow opens the highlight colors; picking one closes them; Escape closes too", () => {
        const {onColor} = open();
        expect(screen.queryByRole("button", {name: "Blue highlight"})).toBeNull();
        fireEvent.click(screen.getByRole("button", {name: "Highlight colors"}));
        fireEvent.click(screen.getByRole("button", {name: "Blue highlight"}));
        expect(onColor).toHaveBeenCalledWith("blue");
        expect(screen.queryByRole("button", {name: "Blue highlight"})).toBeNull();
        fireEvent.click(screen.getByRole("button", {name: "Highlight colors"}));
        fireEvent.keyDown(document, {key: "Escape"});
        expect(screen.queryByRole("button", {name: "No highlight"})).toBeNull();
    });

    it("More colors takes any color, once the picker closes", () => {
        const {onTextColor} = open();
        fireEvent.click(screen.getByRole("button", {name: "Text colors"}));
        const input = screen.getAllByLabelText("More colors")[1] as HTMLInputElement;
        input.value = "#1a2b3c";
        fireEvent.input(input);
        expect(onTextColor).not.toHaveBeenCalled();
        act(() => { input.dispatchEvent(new Event("change", {bubbles: true})); });
        fireEvent.click(screen.getByRole("button", {name: "Text color"}));
        expect(onTextColor.mock.calls).toEqual([["x1a2b3c"], ["x1a2b3c"]]);
    });

    it("the text color button repeats the last color picked", () => {
        const {onTextColor} = open();
        fireEvent.click(screen.getByRole("button", {name: "Text colors"}));
        fireEvent.click(screen.getByRole("button", {name: "Teal text"}));
        fireEvent.click(screen.getByRole("button", {name: "Text color"}));
        expect(onTextColor.mock.calls).toEqual([["teal"], ["teal"]]);
    });
});
