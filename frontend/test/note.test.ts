import {expect} from "chai";
import {check_note} from "../src/validate.ts";

describe("create note: check_note", () => {
    it("needs a title or some text", () => {
        expect(check_note("", "")).to.equal("Write a title or some text first");
        expect(check_note("   ", "\n  ")).to.equal("Write a title or some text first");
    });

    it("accepts a title only, text only, or both", () => {
        expect(check_note("Groceries", "")).to.equal("");
        expect(check_note("", "milk, eggs")).to.equal("");
        expect(check_note("Groceries", "milk, eggs")).to.equal("");
    });

    it("limits the title to 200 characters, not counting outer spaces", () => {
        expect(check_note("a".repeat(200), "")).to.equal("");
        expect(check_note(`  ${"a".repeat(200)}  `, "")).to.equal("");
        expect(check_note("a".repeat(201), "")).to.equal("Title is too long (200 characters max)");
    });

    it("limits the note to 20000 characters", () => {
        expect(check_note("x", "a".repeat(20000))).to.equal("");
        expect(check_note("x", "a".repeat(20001))).to.equal("Note is too long (20000 characters max)");
    });

    it("allows < in plain text but refuses code in a real tag", () => {
        expect(check_note("x", "a < b; oncall = 1")).to.equal("");
        expect(check_note("x", '<a title="<" onclick=alert(1)>x</a>')).to.equal("Scripts are not allowed in a note");
    });

    it("counts an emoji as one character, like the backend", () => {
        expect(check_note("a" + "\u{1F600}".repeat(199), "")).to.equal("");
        expect(check_note("\u{1F600}".repeat(201), "")).to.equal("Title is too long (200 characters max)");
    });
});
