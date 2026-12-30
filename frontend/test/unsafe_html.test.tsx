/** @jest-environment jsdom */
// a note with harmful HTML (for example from a hacked server) must not bring any of it into the page
import {render, screen} from "@testing-library/react";
import Editor from "../src/component/Editor.tsx";
import NoteList from "../src/component/NoteList.tsx";

jest.mock("../src/api", () => ({api: {}, error_message: () => "", error_status: () => undefined}));

const attacks = [
    "<b>x</b><script>alert(1)</script>",
    "<b>x</b><img src=x onerror=alert(1)>",
    "<b onclick=alert(1)>x</b>",
    "<b/onmouseover=alert(1)>x</b>",
    "<b>x</b><scr<script>ipt>alert(1)</script>",
    "<b>x</b><svg><style><img src=x onerror=alert(1)></style></svg>",
    "<b>x</b><iframe srcdoc='<script>alert(1)</script>'></iframe>",
    "<b>x</b><a href='javascript:alert(1)'>go</a>",
    "<b title='>' onclick='alert(1)'>x</b>",
    "<mark class='hl-xffee00\" onclick=\"alert(1)' style='background:url(//evil)'>x</mark>",
    "<span class=\"tc-red\" style=\"position:fixed\" onfocus=alert(1) tabindex=0>x</span>",
    "<b>x</b><!--><img src=x onerror=alert(1)>-->",
];
const safe_tags = /^(B|I|U|S|MARK|SPAN|DIV|P|BR|H3|UL|OL|LI|PRE|CODE|HR|BLOCKQUOTE|STRONG|EM|STRIKE)$/;

function expect_safe(root: Element) {
    for (const el of root.querySelectorAll("*")) {
        expect(el.tagName).toMatch(safe_tags);
        for (const a of el.attributes) {
            if (a.name === "style") expect(a.value).toMatch(/^--(hl|tc):\s*#[0-9a-f]{6};?$/);
            else expect(a.name).toBe("class");
        }
    }
}

it.each(attacks)("is harmless in the editor and on the card: %s", (content) => {
    document.queryCommandState = () => false; // jsdom has none
    const note = {id: "n", title: "T", content, createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z"};
    const editor = render(<Editor note={note} onSave={() => {}} onCancel={() => {}} onExpired={() => {}} />);
    const box = screen.getByRole("textbox", {name: "Note text"});
    expect(box.textContent).toContain("x");
    expect_safe(box);
    editor.unmount();
    const {container} = render(<NoteList notes={[note]} onOpen={() => {}} />);
    container.querySelectorAll(".card-text").forEach(expect_safe);
});
