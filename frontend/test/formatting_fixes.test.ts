import {expect} from "chai";
import {sanitize, to_plain} from "../src/rich_text.ts";

describe("plain text of number codes and styled text", () => {
    it("reads number codes once, and keeps a line after colored text", () => {
        expect(to_plain("<p>one&#32;two&#x21;</p>")).to.equal("one two!");
        expect(to_plain("<p>&amp;#32;</p>")).to.equal("&#32;");
        expect(to_plain("<p>&#9999999;</p>")).to.equal("&#9999999;");
        expect(to_plain('<span class="tc-red">one</span><blockquote>two</blockquote>')).to.equal("one\ntwo");
    });
});

// the editor puts zero-width spaces in to hold the cursor in an empty highlight; they must never be saved

describe("formatting fixes: cursor markers", () => {
    it("drops zero-width spaces from saved content", () => {
        expect(sanitize("ab​c")).to.equal("abc");
        expect(sanitize('<mark class="hl-green">​hi</mark>​ more')).to.equal('<mark class="hl-green">hi</mark> more');
    });

    it("drops a highlight that was started but never typed in", () => {
        expect(sanitize('a<mark class="hl-yellow">​</mark>b')).to.equal("ab");
        expect(sanitize('<mark class="hl-pink"></mark>')).to.equal("");
    });

    it("keeps a real highlight", () => {
        expect(sanitize('<mark class="hl-pink">x</mark>')).to.equal('<mark class="hl-pink">x</mark>');
    });

    it("keeps a line break between text and a block that follows it", () => {
        expect(to_plain('start <mark class="hl-yellow">marked</mark> unmarked<div>quoteline</div><div>after</div>'))
            .to.equal("start marked unmarked\nquoteline\nafter");
        expect(to_plain("<b>one</b><blockquote>two</blockquote>")).to.equal("one\ntwo");
    });

    it("previews without the markers", () => {
        expect(to_plain(sanitize('<div><mark class="hl-yellow">​marked</mark>​ text</div>'))).to.equal("marked text");
    });
});
