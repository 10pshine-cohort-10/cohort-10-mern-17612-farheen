import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import Field from "../src/component/Field.tsx";
import {check_name, check_email, check_pass, check_confirm, check_filled} from "../src/validate.ts";

const field = (error: string, ok = "") => renderToStaticMarkup(createElement(Field, {
    id: "email", name: "email", label: "Email", type: "email", value: "x", error, ok,
    autoComplete: "email", onChange: () => {}, onBlur: () => {},
}));

describe("auth forms: field messages", () => {
    it("accepts valid sign up data with no messages", () => {
        expect(check_name("Ali Khan")).to.equal("");
        expect(check_email("ali@example.com")).to.equal("");
        expect(check_pass("Abcdef1!")).to.equal("");
        expect(check_confirm("Abcdef1!", "Abcdef1!")).to.equal("");
    });

    it("shows required messages for missing fields", () => {
        expect(check_name("  ")).to.equal("Name is required");
        expect(check_email("")).to.equal("Email is required");
        expect(check_pass("")).to.equal("Password is required");
        expect(check_confirm("Abcdef1!", "")).to.equal("Please retype your password");
        expect(check_filled("Password")("")).to.equal("Password is required");
    });

    it("rejects an invalid email format", () => {
        for (const bad of ["ali", "ali@", "ali@example", "a b@example.com"]) {
            expect(check_email(bad)).to.equal("Enter a valid email, like name@example.com");
        }
    });

    it("rejects a too short password", () => {
        expect(check_pass("Ab1!")).to.equal("Almost there · needs 8+ characters");
    });

    it("rejects a retyped password that does not match", () => {
        expect(check_confirm("Abcdef1!", "Abcdef1?")).to.equal("Passwords do not match");
    });

    it("renders the error under the field and marks the input invalid", () => {
        const html = field("Email is required");
        expect(html).to.contain('aria-invalid="true"');
        expect(html).to.contain('aria-describedby="email-error"');
        expect(html).to.contain('<p class="field-error" id="email-error">Email is required</p>');
    });

    it("renders no error state for a valid field", () => {
        const html = field("");
        expect(html).not.to.contain("aria-invalid");
        expect(html).to.contain('<p class="field-error ok" id="email-error"></p>');
    });
});

describe("log in email", () => {
    it("lets older accounts sign in, but still needs an email that is not too long", () => {
        expect(check_email("_ali@example.com")).to.equal("Enter a valid email, like name@example.com");
        expect(check_email("_ali@example.com", false)).to.equal("");
        expect(check_email(" ", false)).to.equal("Email is required");
        expect(check_email(`${"a".repeat(150)}@b.co`, false)).to.equal("Email is too long (150 characters max)");
    });
});

describe("name length", () => {
    it("counts a rare letter as one character, like the backend", () => {
        expect(check_name("\u{10400}".repeat(20))).to.equal("");
        expect(check_name("\u{10400}".repeat(21))).to.equal("Name needs 2 to 20 characters");
    });
});
