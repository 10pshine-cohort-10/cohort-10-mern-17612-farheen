import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import FormatToolbar from "../src/component/FormatToolbar.tsx";
import NoteList from "../src/component/NoteList.tsx";
import {highlight_colors, active_formats, is_rich, plain_to_html, run_action, sanitize, to_plain,
    type FormatAction, type FormatContext} from "../src/rich_text.ts";

// a fake editor that records what each action asked for
const fake = (inside: string[] = []) => {
    const calls: string[] = [];
    const ctx: FormatContext = {
        exec: (command, value) => { calls.push(value ? `${command}:${value}` : command); },
        in_tag: (tag) => inside.includes(tag),
        wrap_mark: (color) => { calls.push(`wrap:${color}`); },
        unwrap_mark: () => { calls.push("unwrap"); },
        clear: () => { calls.push("clear"); },
    };
    return {calls, ctx};
};

const toolbar = (active: FormatAction[] = []) => renderToStaticMarkup(createElement(FormatToolbar, {
    active: new Set(active), color: "green", onAction: () => {}, onColor: () => {},
}));

describe("formatting: actions", () => {
    const cases: [FormatAction, string][] = [
        ["bold", "bold"], ["italic", "italic"], ["underline", "underline"], ["strike", "strikeThrough"],
        ["bullet", "insertUnorderedList"], ["numbered", "insertOrderedList"],
    ];
    for (const [action, command] of cases) {
        it(`${action} runs ${command}`, () => {
            const {calls, ctx} = fake();
            run_action(action, ctx);
            expect(calls).to.deep.equal([command]);
        });
    }

    it("heading turns a line into a heading, and back into a paragraph", () => {
        const off = fake();
        run_action("heading", off.ctx);
        expect(off.calls).to.deep.equal(["formatBlock:h3"]);
        const on = fake(["h3"]);
        run_action("heading", on.ctx);
        expect(on.calls).to.deep.equal(["formatBlock:p"]);
    });

    it("highlight wraps in the chosen color, or removes an existing highlight", () => {
        for (const color of ["yellow", "green", "pink"] as const) {
            const {calls, ctx} = fake();
            run_action("highlight", ctx, color);
            expect(calls).to.deep.equal([`wrap:${color}`]);
        }
        const inside = fake(["mark"]);
        run_action("highlight", inside.ctx, "pink");
        expect(inside.calls).to.deep.equal(["unwrap"]);
    });

    it("clear formatting clears", () => {
        const {calls, ctx} = fake();
        run_action("clear", ctx);
        expect(calls).to.deep.equal(["clear"]);
    });
});

describe("formatting: active state", () => {
    it("reads the browser state and the tags around the selection", () => {
        const on = active_formats(["MARK", "H3", "U"], (c) => c === "bold" || c === "insertOrderedList");
        expect([...on].sort()).to.deep.equal(["bold", "heading", "highlight", "numbered", "underline"]);
        expect(active_formats(["S"], () => false).has("strike")).to.equal(true);
        expect(active_formats([], () => false).size).to.equal(0);
    });

    it("marks active buttons with aria-pressed", () => {
        const html = toolbar(["bold", "highlight"]);
        expect(html).to.include('aria-label="Bold" aria-pressed="true"');
        expect(html).to.include('aria-label="Italic" aria-pressed="false"');
        expect(html).to.include('aria-label="Highlight" aria-pressed="true"');
    });

    it("has every action and all highlight colors", () => {
        const html = toolbar();
        for (const label of ["Bold", "Italic", "Underline", "Strikethrough", "Heading", "Bullet list", "Numbered list", "Highlight", "Clear formatting"]) {
            expect(html).to.include(`aria-label="${label}"`);
        }
        expect(html).to.include('aria-label="Green highlight" aria-pressed="true"');
        expect(html.match(/class="fmt-color hl-/g)).to.have.length(highlight_colors.length);
        expect(html).not.to.match(/aria-label="Clear formatting"[^>]*aria-pressed/);
    });
});

describe("formatting: stored content", () => {
    it("keeps allowed tags and the 3 highlight classes", () => {
        const html = "<h3>Plan</h3><b>a</b><i>b</i><u>c</u><s>d</s><ol><li>1</li></ol><ul><li>x</li></ul><mark class=\"hl-pink\">e</mark>";
        expect(sanitize(html)).to.equal(html);
    });

    it("drops scripts, unknown tags and every other attribute", () => {
        expect(sanitize('<b onclick="x()">hi</b><script>alert(1)</script><img src=x onerror=alert(1)>'))
            .to.equal("<b>hi</b>alert(1)");
        expect(sanitize('<mark class="hl-red" style="color:red">x</mark>')).to.equal('<mark class="hl-yellow">x</mark>');
        expect(sanitize('<a href="javascript:x">link</a>')).to.equal("link");
    });

    it("escapes stray < and & in text", () => {
        expect(sanitize("1 < 2 & 3 > 2 &amp; ok")).to.equal("1 &lt; 2 &amp; 3 &gt; 2 &amp; ok");
    });

    it("treats plain notes as plain text", () => {
        expect(is_rich("milk\neggs")).to.equal(false);
        expect(is_rich("<img src=x>")).to.equal(false);
        expect(is_rich("<b>milk</b>")).to.equal(true);
        expect(to_plain("milk\neggs")).to.equal("milk\neggs");
        expect(plain_to_html("a < b\nc & d")).to.equal("a &lt; b<br>c &amp; d");
    });

    it("shows a formatted note's formatting on the card, cleaned", () => {
        expect(to_plain("<h3>Plan</h3><ul><li>milk &amp; eggs</li></ul>")).to.equal("Plan\nmilk & eggs");
        const html = renderToStaticMarkup(createElement(NoteList, {
            notes: [{id: "n1", title: "Plan", content: '<b onclick="x()">milk</b> and <i>eggs</i>', createdAt: "2026-11-26T10:00:00.000Z", updatedAt: "2026-11-26T10:00:00.000Z"}],
            onOpen: () => {},
        }));
        expect(html).to.include('<div class="card-text rich-view card-rich"><b>milk</b> and <i>eggs</i></div>');
        expect(html).not.to.include("onclick");
        // a note with tags we never write (like a script) is shown as plain text, not as HTML
        const plain = renderToStaticMarkup(createElement(NoteList, {
            notes: [{id: "n2", title: "x", content: "<script>bad()</script>", createdAt: "2026-11-26T10:00:00.000Z", updatedAt: "2026-11-26T10:00:00.000Z"}],
            onOpen: () => {},
        }));
        expect(plain).not.to.include("<script");
    });
});
