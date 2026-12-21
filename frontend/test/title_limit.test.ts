import {expect} from "chai";
import {check_note, clip_title, title_count, title_max} from "../src/validate.ts";

describe("title limit", () => {
    it("is 200 characters, like the backend", () => {
        expect(title_max).to.equal(200);
    });

    it("shows a counter like 45/200", () => {
        expect(title_count("a".repeat(45))).to.deep.equal({text: "45/200", full: false});
        expect(title_count("")).to.deep.equal({text: "0/200", full: false});
    });

    it("marks the counter full at the maximum", () => {
        expect(title_count("a".repeat(199)).full).to.equal(false);
        expect(title_count("a".repeat(200))).to.deep.equal({text: "200/200", full: true});
    });

    it("stops input at the maximum, also for pasted text and emoji", () => {
        expect(clip_title("a".repeat(250))).to.have.length(200);
        expect(clip_title("short")).to.equal("short");
        expect([...clip_title("\u{1F600}".repeat(201))]).to.have.length(200);
    });

    it("still reports the existing message for a title over the limit", () => {
        expect(check_note("a".repeat(201), "")).to.equal("Title is too long (200 characters max)");
    });
});

describe("title needs text", () => {
    it("refuses only numbers or symbols, allows numbers beside text and an empty title", () => {
        for (const bad of ["12345", " 12/12 ", "!!!", "🎉"]) expect(check_note(bad, "milk"), bad).to.equal("Title needs some text, not only numbers, symbols or emojis");
        for (const ok of ["Budget 2026", "اردو 1", "Party 🎉", ""]) expect(check_note(ok, "milk"), ok).to.equal("");
    });
});
