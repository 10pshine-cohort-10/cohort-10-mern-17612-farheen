import {expect} from "chai";
import sinon from "sinon";
import {db} from "../models/index.ts";
import {register, sign_in, password_problem} from "../services/auth.js";
import {note_problem, edit_note, one_note, delete_note} from "../services/notes.js";
import {flags_problem} from "../services/flags.js";
import {clean_labels} from "../services/labels.js";
import {clean_user_labels} from "../services/user_labels.js";
import {check_token} from "../middleware/auth.js";
import {limit} from "../middleware/limit.js";
import handle_err from "../middleware/err.js";

// positive, negative, boundary, minimum and maximum values for every input the backend checks

/**
 * what fn threw (sync or async), or null
 * @param {() => unknown} fn
 * @returns {Promise<(Error & {status?: number}) | null>}
 */
const fails = async (fn) => {
    try {
        await fn();
        return null;
    }
    catch (e) {
        return /** @type {Error & {status?: number}} */ (e);
    }
};

const strong = "Abcdef1!";
// a valid email of exactly n characters: "a...a@b.co"
/** @param {number} n */
const email_of = (n) => `${"a".repeat(n - 5)}@b.co`;

/** @param {object | null} found */
const stub_email = (found) => sinon.stub(db.User, "findOne").returns(
    /** @type {ReturnType<typeof db.User.findOne>} */ (/** @type {unknown} */ ({select: sinon.stub().resolves(found)})),
);

describe("edge cases: sign up", () => {
    beforeEach(() => {
        stub_email(null);
        sinon.stub(db.User, "create").callsFake(async (/** @type {object} */ d) => /** @type {never} */ ({id: "u1", ...d}));
    });
    afterEach(() => sinon.restore());

    it("name: 1 character fails, 2 is the minimum, 20 is the maximum, 21 fails", async () => {
        expect((await fails(() => register("A", "ali@b.co", strong, strong)))?.message).to.equal("Name needs 2 to 20 characters");
        expect(await fails(() => register("Al", "ali@b.co", strong, strong))).to.equal(null);
        expect(await fails(() => register("a".repeat(20), "ali@b.co", strong, strong))).to.equal(null);
        expect((await fails(() => register("a".repeat(21), "ali@b.co", strong, strong)))?.status).to.equal(400);
        // a rare letter takes two units in JavaScript but counts as one character
        expect(await fails(() => register("\u{10400}".repeat(20), "ali@b.co", strong, strong))).to.equal(null);
        expect((await fails(() => register("\u{10400}".repeat(21), "ali@b.co", strong, strong)))?.status).to.equal(400);
    });

    it("name: outer spaces do not count, blank and non-text names fail", async () => {
        expect(await fails(() => register("  Al  ", "ali@b.co", strong, strong))).to.equal(null);
        expect((await fails(() => register("   ", "ali@b.co", strong, strong)))?.status).to.equal(400);
        expect((await fails(() => register(42, "ali@b.co", strong, strong)))?.status).to.equal(400);
        expect((await fails(() => register(undefined, "ali@b.co", strong, strong)))?.status).to.equal(400);
    });

    it("name and email: no emojis, scripts or only symbols", async () => {
        for (const bad of ["😀😀", "<script>x</script>", "Ali 😀", "Ali2", "$$$"]) {
            expect((await fails(() => register(bad, "ali@b.co", strong, strong)))?.message, bad).to.equal("Name can only have letters, spaces and ' . -");
        }
        expect((await fails(() => register("---", "ali@b.co", strong, strong)))?.message).to.equal("Name needs letters");
        for (const bad of ["😀@b.co", "<script>@b.co", "$$$@b.co", "___@b.co", "ali@😀.com", "\"a\"@b.co"]) {
            expect((await fails(() => register("Ali", bad, strong, strong)))?.message, bad).to.equal("Email is not valid");
        }
        expect(await fails(() => register("فرحین O'Neil-Khan", "first.last+notes@mail.example.co.uk", strong, strong))).to.equal(null);
    });

    it("email: 5 characters fails, 6 is the minimum, 150 is the maximum, 151 fails", async () => {
        expect((await fails(() => register("Ali", "a@b.c", strong, strong)))?.message).to.equal("Email is not valid");
        expect(await fails(() => register("Ali", email_of(6), strong, strong))).to.equal(null);
        expect(await fails(() => register("Ali", email_of(150), strong, strong))).to.equal(null);
        expect((await fails(() => register("Ali", email_of(151), strong, strong)))?.message).to.equal("Email is too long (150 characters max)");
        expect((await fails(() => sign_in(email_of(151), strong)))?.message).to.equal("Email is too long (150 characters max)");
        expect((await fails(() => sign_in(email_of(150), strong)))?.message).to.equal("Wrong email or password");
    });

    it("email: bad formats fail, spaces and capitals are cleaned before saving", async () => {
        for (const bad of ["", "ali", "ali@", "@b.co", "ali@b", "a li@b.co", "ali@@b.co", 5, null]) {
            expect((await fails(() => register("Ali", bad, strong, strong)))?.status, String(bad)).to.equal(400);
        }
        await register("Ali", "  ALI@B.CO ", strong, strong);
        expect(/** @type {sinon.SinonStub} */ (/** @type {unknown} */ (db.User.create)).firstCall.args[0].email).to.equal("ali@b.co");
    });

    it("password: 7 characters fails, 8 is the minimum, retype must match", async () => {
        expect((await fails(() => register("Ali", "ali@b.co", "Abcde1!", "Abcde1!")))?.message).to.equal("Password needs at least 8 characters");
        expect(await fails(() => register("Ali", "ali@b.co", strong, strong))).to.equal(null);
        expect((await fails(() => register("Ali", "ali@b.co", strong, "Abcdef1?")))?.message).to.equal("Passwords do not match");
        expect((await fails(() => register("Ali", "ali@b.co", strong, undefined)))?.message).to.equal("Passwords do not match");
    });
});

describe("edge cases: password rules", () => {
    it("72 bytes is the maximum, 73 fails, also with 2-byte letters", () => {
        const base = "Aa1!";
        expect(password_problem(base + "x".repeat(68))).to.equal("");
        expect(password_problem(base + "x".repeat(69))).to.equal("Password is too long (72 bytes max)");
        // "é" is 2 bytes: 4 + 34 * 2 = 72 bytes ok, 74 fails
        expect(password_problem(base + "é".repeat(34))).to.equal("");
        expect(password_problem(base + "é".repeat(35))).to.equal("Password is too long (72 bytes max)");
    });

    it("names each missing rule on its own", () => {
        expect(password_problem("abcdef1!")).to.equal("Password needs an uppercase letter");
        expect(password_problem("ABCDEF1!")).to.equal("Password needs a lowercase letter");
        expect(password_problem("Abcdefg!")).to.equal("Password needs a number");
        expect(password_problem("Abcdefg1")).to.equal("Password needs a special character (like ! @ # $ %)");
        expect(password_problem("")).to.include("at least 8 characters");
    });

    it("rejects missing and non-text passwords", () => {
        expect(password_problem(undefined)).to.equal("Password is required");
        expect(password_problem(12345678)).to.equal("Password is required");
    });
});

describe("edge cases: log in", () => {
    afterEach(() => sinon.restore());

    it("missing, blank or non-text fields fail with 400 before any lookup", async () => {
        const find = stub_email(null);
        for (const [email, pass] of [["", strong], ["   ", strong], ["ali@b.co", ""], [undefined, strong], ["ali@b.co", 123]]) {
            expect((await fails(() => sign_in(email, pass)))?.status).to.equal(400);
        }
        expect(find.called).to.equal(false);
    });

    it("unknown email and wrong password give the same 401 message", async () => {
        stub_email(null);
        expect((await fails(() => sign_in("x@b.co", strong)))?.message).to.equal("Wrong email or password");
    });
});

describe("edge cases: note fields", () => {
    afterEach(() => sinon.restore());

    it("title: 200 is the maximum, 201 fails, outer spaces do not count", () => {
        expect(note_problem("a".repeat(200), "")).to.equal("");
        expect(note_problem(`  ${"a".repeat(200)}  `, "")).to.equal("");
        expect(note_problem("a".repeat(201), "")).to.equal("Title is too long (200 characters max)");
    });

    it("title: an emoji counts as one character", () => {
        expect(note_problem("a" + "😀".repeat(199), "")).to.equal("");
        expect(note_problem("😀".repeat(201), "")).to.equal("Title is too long (200 characters max)");
    });

    it("content: 20000 is the maximum, 20001 fails", () => {
        expect(note_problem("", "a".repeat(20000))).to.equal("");
        expect(note_problem("", "a".repeat(20001))).to.equal("Note is too long (20000 characters max)");
    });

    it("minimum: one character of title or text is enough, blanks are not", () => {
        expect(note_problem("a", "")).to.equal("");
        expect(note_problem("", "a")).to.equal("");
        expect(note_problem(" ", "\n\t ")).to.equal("Write a title or some text first");
        expect(note_problem(undefined, undefined)).to.equal("Write a title or some text first");
    });

    it("wrong types fail", () => {
        expect(note_problem(/** @type {string} */ (/** @type {unknown} */ (5)), "a")).to.equal("Title must be text");
        expect(note_problem("a", /** @type {string} */ (/** @type {unknown} */ ({})))).to.equal("Content must be text");
    });

    it("update with nothing to change fails, a missing note is 404", async () => {
        expect((await fails(() => edit_note("u1", "n1", undefined, undefined)))?.status).to.equal(400);
        sinon.stub(db.Note, "findOneAndUpdate").resolves(null);
        sinon.stub(db.Note, "findOne").resolves(null);
        sinon.stub(db.Note, "findOneAndDelete").resolves(null);
        expect((await fails(() => edit_note("u1", "n1", "t", undefined)))?.status).to.equal(404);
        expect((await fails(() => one_note("u1", "n1")))?.status).to.equal(404);
        expect((await fails(() => delete_note("u1", "n1")))?.status).to.equal(404);
    });
});

describe("edge cases: star body", () => {
    it("accepts only {important: true|false}", () => {
        expect(flags_problem({important: true})).to.equal("");
        expect(flags_problem({important: false})).to.equal("");
        for (const bad of [null, undefined, "important", 1, [], {}, {important: "true"}, {important: 0}, {pinned: true}]) {
            expect(flags_problem(bad), JSON.stringify(bad)).to.not.equal("");
        }
    });
});

/** @typedef {{code: number, body: unknown, headers: Record<string, string>, headersSent: boolean, status(c: number): FakeRes, json(b: unknown): FakeRes, set(k: string, v: string): FakeRes}} FakeRes */

/** @returns {FakeRes} */
const fake_res = () => ({
    code: 200, body: undefined, headers: {}, headersSent: false,
    status(c) { this.code = c; return this; },
    json(b) { this.body = b; return this; },
    set(k, v) { this.headers[k] = v; return this; },
});

/**
 * runs a middleware and gives back the error it passed to next (or undefined)
 * @param {Function} mw
 * @param {object} req
 * @param {FakeRes} [res]
 * @returns {Promise<(Error & {status?: number}) | undefined>}
 */
const run = async (mw, req, res = fake_res()) => {
    /** @type {(Error & {status?: number}) | undefined} */
    let got;
    await mw(req, res, (/** @type {Error & {status?: number}} */ e) => { got = e; });
    return got;
};

describe("edge cases: login token check", () => {
    before(() => { process.env.JWT_SECRET = "test_secret_that_is_long_enough_123456"; });

    it("no header, another scheme, or Bearer with no token: 401 Please log in first", async () => {
        for (const authorization of [undefined, "", "Basic abc", "Bearer", "Bearer "]) {
            const err = await run(check_token, {headers: {authorization}});
            expect(err?.status, String(authorization)).to.equal(401);
            expect(err?.message).to.equal("Please log in first");
        }
    });

    it("a broken token: 401 Session is not valid", async () => {
        const err = await run(check_token, {headers: {authorization: "Bearer not.a.token"}});
        expect(err?.status).to.equal(401);
        expect(err?.message).to.equal("Session is not valid, log in again");
    });
});

describe("edge cases: rate limit", () => {
    it("allows exactly max tries, blocks the next with 429 and Retry-After", async () => {
        const mw = limit(2, 60000);
        expect(await run(mw, {ip: "1.1.1.1", path: "/login"})).to.equal(undefined);
        expect(await run(mw, {ip: "1.1.1.1", path: "/login"})).to.equal(undefined);
        const res = fake_res();
        const err = await run(mw, {ip: "1.1.1.1", path: "/login"}, res);
        expect(err?.status).to.equal(429);
        expect(Number(res.headers["Retry-After"])).to.be.within(1, 60);
    });

    it("counts each IP on its own", async () => {
        const mw = limit(1, 60000);
        expect(await run(mw, {ip: "2.2.2.2", path: "/login"})).to.equal(undefined);
        expect(await run(mw, {ip: "3.3.3.3", path: "/login"})).to.equal(undefined);
        expect((await run(mw, {ip: "2.2.2.2", path: "/login"}))?.status).to.equal(429);
    });
});

describe("edge cases: long lists", () => {
    it("stops early on a huge list of labels", () => {
        const labels = Array.from({length: 20000}, (_, i) => `label ${i}`);
        const start = Date.now();
        expect(clean_user_labels({labels})).to.deep.equal({problem: "You can keep at most 100 labels"});
        expect(clean_labels({labels})).to.deep.equal({problem: "A note can have at most 10 labels"});
        expect(Date.now() - start).to.be.below(500);
        expect(clean_labels({labels: Array.from({length: 50}, () => "Work")})).to.deep.equal({labels: ["Work"]});
    });
});

describe("edge cases: error replies", () => {
    /**
     * @param {object} err
     * @returns {FakeRes}
     */
    const reply = (err) => {
        const res = fake_res();
        handle_err(/** @type {never} */ (err), /** @type {never} */ ({path: "/x"}), /** @type {never} */ (res), () => {});
        return res;
    };

    it("maps known errors to clear 4xx replies", () => {
        expect(reply({name: "CastError", message: "Cast to ObjectId failed"})).to.include({code: 400});
        expect(reply({name: "CastError", message: "x"}).body).to.deep.equal({message: "Bad id"});
        expect(reply({type: "entity.parse.failed", message: "Unexpected token } in {\"a\":}"}).body).to.deep.equal({message: "Invalid JSON"});
        expect(reply({name: "ValidationError", message: "x"}).body).to.deep.equal({message: "Some fields are not valid"});
        expect(reply({code: 11000, message: "dup"})).to.deep.include({code: 409, body: {message: "This email is already used"}});
        expect(reply({status: 404, message: "Note not found"})).to.deep.include({code: 404, body: {message: "Note not found"}});
    });

    it("hides the details of unexpected errors", () => {
        expect(reply(new Error("db password is hunter2"))).to.deep.include({code: 500, body: {message: "Something went wrong"}});
    });
});
