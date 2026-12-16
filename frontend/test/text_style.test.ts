import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import FormatToolbar from "../src/component/FormatToolbar.tsx";
import {font_sizes, is_rich, sanitize, text_colors, to_plain} from "../src/rich_text.ts";

describe("text size and color: stored content", () => {
    it("keeps our size and color classes on a span", () => {
        for (const s of ["small", "large", "huge"]) expect(sanitize(`<span class="fs-${s}">a</span>`)).to.equal(`<span class="fs-${s}">a</span>`);
        for (const c of text_colors) expect(sanitize(`<span class="tc-${c}">a</span>`)).to.equal(`<span class="tc-${c}">a</span>`);
        expect(sanitize('<span class="fs-large tc-blue">a</span>')).to.equal('<span class="fs-large tc-blue">a</span>');
    });

    it("drops unknown classes, inline styles and event handlers", () => {
        expect(sanitize('<span class="fs-giant evil" style="color:red" onclick="x()">a</span>')).to.equal("<span>a</span>");
        expect(sanitize('<span class="tc-red" style="font-size:90px">a</span>')).to.equal('<span class="tc-red">a</span>');
        expect(sanitize("<span class=\"tc-red\" onmouseover='x()'>a</span>")).to.equal('<span class="tc-red">a</span>');
    });

    it("drops a size or color that was started but never typed in", () => {
        expect(sanitize('a<span class="fs-huge">​</span>b')).to.equal("ab");
        expect(sanitize('<span class="tc-blue"></span>')).to.equal("");
    });

    it("counts as formatted and previews as plain text", () => {
        expect(is_rich('<span class="fs-large">Big</span>')).to.equal(true);
        expect(to_plain('<span class="tc-red">Red</span> and <span class="fs-huge">huge</span>')).to.equal("Red and huge");
    });
});

describe("text size and color: toolbar", () => {
    const render = (size: "" | "large" = "", textColor: "" | "blue" = "") => renderToStaticMarkup(createElement(FormatToolbar, {
        active: new Set(), color: "yellow", onAction: () => {}, onColor: () => {},
        size, onSize: () => {}, textColor, onTextColor: () => {},
    }));

    it("has the four sizes, Normal pressed by default", () => {
        const html = render();
        for (const s of font_sizes) expect(html).to.include(`aria-label="${s.label} text"`);
        expect(html).to.include('aria-label="Normal text" title="Normal text" aria-pressed="true"');
        expect(render("large")).to.include('aria-label="Large text" title="Large text" aria-pressed="true"');
    });

    it("has a default and five text colors, the chosen one pressed", () => {
        const html = render("", "blue");
        expect(html).to.include('aria-label="Default text color"');
        for (const c of ["Red", "Blue", "Green", "Purple", "Brown"]) expect(html).to.include(`aria-label="${c} text"`);
        expect(html).to.include('aria-label="Blue text" title="Blue text" aria-pressed="true"');
    });

    it("leaves the size and color controls out when no handler is given", () => {
        const html = renderToStaticMarkup(createElement(FormatToolbar, {active: new Set(), color: "yellow", onAction: () => {}, onColor: () => {}}));
        expect(html).not.to.include("Text size");
        expect(html).not.to.include("Text color");
    });
});
