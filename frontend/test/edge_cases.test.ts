import {expect} from "chai";
import type {Note} from "../src/api";
import {check_name, check_email, check_pass, check_confirm, check_filled, check_note, clip_title, email_max, too_long, title_count, title_max, pass_strength} from "../src/validate.ts";
import {sanitize, to_plain, is_rich, plain_to_html} from "../src/rich_text.ts";
import {sort_notes, group_by_day, day_label, sort_options} from "../src/note_time.ts";
import {order_notes, with_flags} from "../src/note_flags.ts";
import {search_notes} from "../src/search_notes.ts";
import {note_stats, initials} from "../src/note_stats.ts";

// positive, negative, boundary, minimum and maximum values for the frontend checks (same limits as the backend)

const email_of = (n: number) => `${"a".repeat(n - 5)}@b.co`;
const note = (id: string, over: Partial<Note> = {}): Note =>
    ({id, title: id, content: "", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", ...over});

describe("edge cases: sign up fields", () => {
    it("name: 1 fails, 2 is the minimum, 50 the maximum, 51 fails", () => {
        expect(check_name("A")).to.equal("Name needs 2 to 50 characters");
        expect(check_name("Al")).to.equal("");
        expect(check_name("a".repeat(50))).to.equal("");
        expect(check_name("a".repeat(51))).to.equal("Name needs 2 to 50 characters");
    });

    it("name: letters from any language, spaces and ' . - are fine; digits and symbols are not", () => {
        for (const ok of ["Farheen Imam", "O'Neil", "Jean-Luc", "Dr. Ali", "فرحین", "José"]) expect(check_name(ok), ok).to.equal("");
        for (const bad of ["Ali2", "Ali_K", "Ali@"]) expect(check_name(bad), bad).to.equal("Name can only have letters, spaces and ' . -");
        expect(check_name("   ")).to.equal("Name is required");
        expect(check_name("---")).to.equal("Name needs letters");
    });

    it("email: no emojis, scripts or only symbols", () => {
        for (const bad of ["😀@b.co", "<script>@b.co", "$$$@b.co", "___@b.co", "ali@😀.com"]) expect(check_email(bad), bad).to.equal("Enter a valid email, like name@example.com");
        expect(check_email("First.Last+notes@mail.example.co.uk")).to.equal("");
    });

    it("email: 5 fails, 6 is the minimum, 150 the maximum, 151 fails", () => {
        expect(check_email("a@b.c")).to.equal("Enter a valid email, like name@example.com");
        expect(check_email(email_of(6))).to.equal("");
        expect(check_email(email_of(150))).to.equal("");
        expect(check_email(email_of(151))).to.equal("Email is too long (150 characters max)");
        expect(too_long(email_of(150), email_max)).to.equal(false);
        expect(too_long(email_of(151), email_max)).to.equal(true);
        expect(check_email("  ali@b.co  ")).to.equal("");
        expect(check_email("")).to.equal("Email is required");
    });

    it("password: 7 fails, 8 is the minimum, 72 bytes the maximum, 73 fails", () => {
        expect(check_pass("Abcde1!")).to.equal("Almost there · needs 8+ characters");
        expect(check_pass("Abcdef1!")).to.equal("");
        expect(check_pass("Aa1!" + "x".repeat(68))).to.equal("");
        expect(check_pass("Aa1!" + "x".repeat(69))).to.equal("Password is too long (72 bytes max)");
        expect(check_pass("Aa1!" + "é".repeat(35))).to.equal("Password is too long (72 bytes max)");
    });

    it("password strength goes from Too weak to Strong as rules are met", () => {
        expect(pass_strength("").level).to.equal(0);
        expect(pass_strength("abcdefgh").name).to.equal("Too weak");
        expect(pass_strength("Abcdefgh").name).to.equal("Weak");
        expect(pass_strength("Abcdefg1").name).to.equal("Almost there");
        expect(pass_strength("Abcdef1!")).to.deep.equal({level: 3, name: "Strong", missing: []});
    });

    it("retype and required checks", () => {
        expect(check_confirm("Abcdef1!", "Abcdef1!")).to.equal("");
        expect(check_confirm("Abcdef1!", "abcdef1!")).to.equal("Passwords do not match");
        expect(check_confirm("Abcdef1!", "")).to.equal("Please retype your password");
        expect(check_filled("Password")(" ")).to.equal("");
        expect(check_filled("Password")("")).to.equal("Password is required");
    });
});

describe("edge cases: note title and text", () => {
    it("title: 199 and 200 fit, 201 is cut back to 200", () => {
        expect(clip_title("a".repeat(199))).to.have.length(199);
        expect(clip_title("a".repeat(title_max))).to.have.length(200);
        expect(clip_title("a".repeat(201))).to.have.length(200);
        expect(title_count("a".repeat(199)).full).to.equal(false);
        expect(title_count("")).to.deep.equal({text: "0/200", full: false});
    });

    it("text: 20000 is the maximum, 20001 fails; one character is the minimum", () => {
        expect(check_note("", "a".repeat(20000))).to.equal("");
        expect(check_note("", "a".repeat(20001))).to.equal("Note is too long (20000 characters max)");
        expect(check_note("a", "")).to.equal("");
        expect(check_note("", "a")).to.equal("");
        expect(check_note(" ", " \n")).to.equal("Write a title or some text first");
    });
});

describe("edge cases: formatted text", () => {
    it("empty and plain input", () => {
        expect(sanitize("")).to.equal("");
        expect(to_plain("")).to.equal("");
        expect(is_rich("")).to.equal(false);
        expect(plain_to_html("")).to.equal("");
    });

    it("unclosed, nested and uppercase tags", () => {
        expect(sanitize("<B>bold")).to.equal("<b>bold");
        expect(sanitize("<b><i>x</i></b>")).to.equal("<b><i>x</i></b>");
        expect(sanitize("<br/>a<BR>")).to.equal("<br>a<br>");
    });

    it("attacks are made harmless", () => {
        expect(sanitize('<svg onload="x()"><b>a</b></svg>')).to.equal("<b>a</b>");
        expect(sanitize("<iframe src=x></iframe>")).to.equal("");
        expect(sanitize('<b style="x" onclick="y">a</b>')).to.equal("<b>a</b>");
        expect(sanitize("<<b>>")).to.equal("&lt;<b>&gt;");
        expect(sanitize('<mark class="hl-pink onclick=x">a</mark>')).to.equal('<mark class="hl-pink">a</mark>');
    });
});

describe("edge cases: sorting, filtering, grouping", () => {
    it("empty lists stay empty in every sort and view", () => {
        for (const o of sort_options) expect(sort_notes([], o.value)).to.deep.equal([]);
        expect(group_by_day([], "created-desc")).to.deep.equal([]);
        expect(order_notes([], true)).to.deep.equal([]);
        expect(search_notes([], "x", "newest")).to.deep.equal([]);
    });

    it("one note stays as it is", () => {
        for (const o of sort_options) expect(sort_notes([note("a")], o.value).map((n) => n.id)).to.deep.equal(["a"]);
    });

    it("equal times keep their order", () => {
        expect(sort_notes([note("a"), note("b"), note("c")], "created-desc").map((n) => n.id)).to.deep.equal(["a", "b", "c"]);
    });

    it("Today starts at local midnight, Yesterday ends just before it", () => {
        const now = new Date(2026, 11, 15, 12);
        expect(day_label(new Date(2026, 11, 15, 0, 0, 0).toISOString(), now)).to.equal("Today");
        expect(day_label(new Date(2026, 11, 14, 23, 59, 59).toISOString(), now)).to.equal("Yesterday");
        expect(day_label(new Date(2026, 11, 14, 0, 0, 0).toISOString(), now)).to.equal("Yesterday");
        expect(day_label(new Date(2026, 11, 13, 23, 59, 59).toISOString(), now)).to.not.match(/Today|Yesterday/);
    });

    it("Yesterday works across a year change", () => {
        expect(day_label(new Date(2026, 11, 31, 20).toISOString(), new Date(2027, 0, 1, 8))).to.equal("Yesterday");
    });

    it("search ignores outer spaces, a blank search shows everything", () => {
        const list = [note("a", {title: "Milk"}), note("b", {title: "Work"})];
        expect(search_notes(list, "  milk ", "newest").map((n) => n.id)).to.deep.equal(["a"]);
        expect(search_notes(list, "   ", "newest")).to.have.length(2);
    });

    it("Important only with no starred notes is empty; unknown ids in the star list are ignored", () => {
        expect(order_notes([note("a"), note("b")], true)).to.deep.equal([]);
        expect(with_flags([note("a")], [{id: "zzz", important: true}])[0].important).to.equal(undefined);
    });
});

describe("edge cases: profile numbers", () => {
    it("no notes, one note, and notes with the same time", () => {
        expect(note_stats([]).lastUpdated).to.equal(null);
        expect(note_stats([note("a")])).to.deep.equal({total: 1, starred: 0, formatted: 0, lastUpdated: "2026-12-01T10:00:00.000Z"});
        expect(note_stats([note("a"), note("b")]).lastUpdated).to.equal("2026-12-01T10:00:00.000Z");
    });

    it("initials from names in any language and with extra spaces", () => {
        expect(initials("فرحین امام")).to.equal("فا");
        expect(initials("  ali   khan  ")).to.equal("AK");
        expect(initials("😀 smile")).to.equal("😀S");
    });
});
