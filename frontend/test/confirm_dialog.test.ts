import {expect} from "chai";
import {readFileSync, readdirSync} from "node:fs";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import ConfirmDialog from "../src/component/ConfirmDialog.tsx";

const render = () => renderToStaticMarkup(createElement(ConfirmDialog, {
    open: true, title: "Remove this note?", message: "\"Groceries\" will be removed. This cannot be undone.",
    confirmLabel: "Remove", onConfirm: () => {}, onCancel: () => {},
}));

describe("delete confirm dialog", () => {
    it("is a labelled dialog with the note's name and both choices", () => {
        const html = render();
        expect(html).to.include('<dialog class="confirm-dialog" aria-labelledby="confirm-title" aria-describedby="confirm-message">');
        expect(html).to.include('<h2 id="confirm-title" class="confirm-title">Remove this note?</h2>');
        expect(html).to.include("&quot;Groceries&quot; will be removed. This cannot be undone.");
        expect(html).to.include(">Cancel</button>");
        expect(html).to.include('class="btn danger" type="button">Remove</button>');
    });

    it("puts Cancel first, so Enter or a stray click does not delete", () => {
        const html = render();
        expect(html.indexOf(">Cancel<")).to.be.lessThan(html.indexOf(">Remove<"));
    });

    it("escapes a note title with HTML in it", () => {
        const html = renderToStaticMarkup(createElement(ConfirmDialog, {
            open: true, title: "Remove this note?", message: "\"<img src=x>\" will be removed.", confirmLabel: "Remove",
            onConfirm: () => {}, onCancel: () => {},
        }));
        expect(html).not.to.include("<img");
    });

    it("no component uses the browser's confirm box any more", () => {
        const dir = new URL("../src/component/", import.meta.url);
        for (const f of readdirSync(dir)) expect(readFileSync(new URL(f, dir), "utf8"), f).not.to.match(/window\.confirm\s*\(/);
    });
});
