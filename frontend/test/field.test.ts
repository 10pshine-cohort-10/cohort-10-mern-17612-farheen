import {expect} from "chai";
import {createElement, type ComponentProps} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import Field from "../src/component/Field.tsx";

const render = (type: string) => renderToStaticMarkup(createElement(Field, {
    id: "password",
    name: "password",
    label: "Password",
    type,
    value: "secret",
    error: "",
    autoComplete: "current-password",
    onChange: () => {},
    onBlur: () => {},
} satisfies ComponentProps<typeof Field>));

describe("password visibility control", () => {
    it("renders a show-password button for password fields", () => {
        const html = render("password");
        expect(html).to.include('type="password"');
        expect(html).to.include('aria-label="Show password"');
        expect(html).to.include('aria-controls="password"');
    });

    it("does not render a visibility button for other fields", () => {
        const html = render("email");
        expect(html).to.include('type="email"');
        expect(html).to.not.include("Show password");
    });
});
