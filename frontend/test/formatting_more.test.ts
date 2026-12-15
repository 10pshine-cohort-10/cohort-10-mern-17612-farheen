import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import FormatToolbar from "../src/component/FormatToolbar.tsx";
import {active_formats, run_action, sanitize, to_plain, is_rich, type FormatAction, type FormatContext} from "../src/rich_text.ts";

const fake = (inside: string[] = []) => {
    const calls: string[] = [];
    const ctx: FormatContext = {
        exec: (command, value) => { calls.push(value ? `${command}:${value}` : command); },
        in_tag: (tag) => inside.includes(tag),
        wrap_mark: () => { calls.push("wrap"); },
        unwrap_mark: () => { calls.push("unwrap"); },
        clear: () => { calls.push("clear"); },
    };
    return {calls, ctx};
};
const toolbar = (active: FormatAction[] = []) => renderToStaticMarkup(createElement(FormatToolbar, {
    active: new Set(active), color: "yellow", onAction: () => {}, onColor: () => {},
}));

describe("more formatting: actions", () => {
    it("quote turns a line into a quote, and back", () => {
        const off = fake();
        run_action("quote", off.ctx);
        expect(off.calls).to.deep.equal(["formatBlock:blockquote"]);
        const on = fake(["blockquote"]);
        run_action("quote", on.ctx);
        expect(on.calls).to.deep.equal(["formatBlock:p"]);
    });

    it("code block turns a line into code, and back", () => {
        const off = fake();
        run_action("code", off.ctx);
        expect(off.calls).to.deep.equal(["formatBlock:pre"]);
        const on = fake(["pre"]);
        run_action("code", on.ctx);
        expect(on.calls).to.deep.equal(["formatBlock:p"]);
    });

    it("divider, undo and redo run once", () => {
        for (const [action, command] of [["divider", "insertHorizontalRule"], ["undo", "undo"], ["redo", "redo"]] as const) {
            const {calls, ctx} = fake();
            run_action(action, ctx);
            expect(calls).to.deep.equal([command]);
        }
    });
});

describe("more formatting: toolbar", () => {
    it("has the new buttons with labels", () => {
        const html = toolbar();
        for (const label of ["Quote", "Code block", "Divider line", "Undo", "Redo"]) expect(html).to.include(`aria-label="${label}"`);
    });

    it("quote and code show a pressed state; divider, undo and redo do not", () => {
        const html = toolbar(["quote", "code"]);
        expect(html).to.include('aria-label="Quote" title="Quote" aria-pressed="true"');
        expect(html).to.include('aria-label="Code block" title="Code block" aria-pressed="true"');
        for (const label of ["Divider line", "Undo", "Redo"]) expect(html).not.to.match(new RegExp(`aria-label="${label}"[^>]*aria-pressed`));
    });

    it("knows when the selection is in a quote or a code block", () => {
        expect([...active_formats(["BLOCKQUOTE"], () => false)]).to.deep.equal(["quote"]);
        expect([...active_formats(["PRE"], () => false)]).to.deep.equal(["code"]);
    });
});

describe("more formatting: stored content", () => {
    it("keeps quote, code and divider, without attributes", () => {
        expect(sanitize("<blockquote>a</blockquote><pre>b</pre><code>c</code><hr>")).to.equal("<blockquote>a</blockquote><pre>b</pre><code>c</code><hr>");
        expect(sanitize('<blockquote cite="javascript:x" onclick="y">a</blockquote>')).to.equal("<blockquote>a</blockquote>");
        expect(sanitize("<hr></hr>")).to.equal("<hr>");
    });

    it("code keeps a script as text, never as a tag", () => {
        expect(sanitize("<pre><script>alert(1)</script></pre>")).to.equal("<pre>alert(1)</pre>");
        expect(sanitize("<pre>&lt;b&gt;</pre>")).to.equal("<pre>&lt;b&gt;</pre>");
    });

    it("counts as formatted and previews as plain lines", () => {
        expect(is_rich("<blockquote>a</blockquote>")).to.equal(true);
        expect(to_plain("<blockquote>Quote</blockquote><hr><pre>code</pre>")).to.equal("Quote\n\ncode");
    });
});
