import {expect} from "chai";
import sinon from "sinon";
import {db} from "../models/index.ts";
import * as notes from "../data/note.ts";
import * as users from "../data/user.ts";

// the data layer: which query each function sends. Every note query must carry the owner's id.
/** @param {unknown} s */
const stub_of = (s) => /** @type {sinon.SinonStub} */ (s);

describe("data layer: notes", () => {
    afterEach(() => sinon.restore());

    it("lists only the user's notes, last updated first", async () => {
        const sort = sinon.stub().resolves([]);
        const find = stub_of(sinon.stub(db.Note, "find")).returns({sort});
        await notes.list_notes("u1");
        expect(find.firstCall.args[0]).to.deep.equal({user: "u1"});
        expect(sort.firstCall.args[0]).to.deep.equal({updatedAt: -1});
    });

    it("reads and deletes by note id and owner together", async () => {
        const one = stub_of(sinon.stub(db.Note, "findOne")).resolves(null);
        const drop = stub_of(sinon.stub(db.Note, "findOneAndDelete")).resolves(null);
        await notes.find_note("u1", "n1");
        await notes.drop_note("u1", "n1");
        expect(one.firstCall.args[0]).to.deep.equal({_id: "n1", user: "u1"});
        expect(drop.firstCall.args[0]).to.deep.equal({_id: "n1", user: "u1"});
    });

    it("every update is limited to the owner, validated, and only a text edit changes the date", async () => {
        const update = stub_of(sinon.stub(db.Note, "findOneAndUpdate")).resolves(null);
        await notes.change_note("u1", "n1", {title: "T"});
        await notes.change_flags("u1", "n1", {important: true});
        await notes.change_color("u1", "n1", "mint");
        await notes.change_archived("u1", "n1", true);
        await notes.change_labels("u1", "n1", ["Work"]);
        await notes.change_title_style("u1", "n1", {title_italic: false});
        expect(update.callCount).to.equal(6);
        update.getCalls().forEach((c, i) => {
            expect(c.args[0]).to.deep.equal({_id: "n1", user: "u1"});
            expect(c.args[2].runValidators).to.equal(true);
            expect(c.args[2].timestamps).to.equal(i === 0 ? undefined : false);
        });
        expect(update.getCall(2).args[1]).to.deep.equal({$set: {color: "mint"}});
    });
});

describe("data layer: users", () => {
    afterEach(() => sinon.restore());

    it("reads the password hash only for sign in", async () => {
        const select = sinon.stub().resolves(null);
        stub_of(sinon.stub(db.User, "findOne")).returns({select});
        const by_id = stub_of(sinon.stub(db.User, "findById")).resolves(null);
        await users.find_by_email("a@b.co");
        await users.find_by_id("u1");
        expect(select.firstCall.args[0]).to.equal("+password");
        expect(by_id.firstCall.args).to.deep.equal(["u1"]);
    });

    it("log out raises the token version of that user only", async () => {
        const update = stub_of(sinon.stub(db.User, "updateOne")).resolves({});
        await users.bump_ver("u1");
        expect(update.firstCall.args).to.deep.equal([{_id: "u1"}, {$inc: {ver: 1}}]);
    });
});
