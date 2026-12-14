import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import DashboardNavbar, {note_count_label} from "../src/component/DashboardNavbar.tsx";

const render = () => renderToStaticMarkup(createElement(DashboardNavbar, {
    userName: "Farheen",
    noteCount: 5,
    onNavigate: () => {},
    onLogout: () => {},
}));

describe("dashboard navbar", () => {
    it("shows a singular and plural note count", () => {
        expect(note_count_label(1)).to.equal("1 note");
        expect(note_count_label(5)).to.equal("5 notes");
    });

    it("renders a working logout action and real dashboard destinations", () => {
        const html = render();
        expect(html).to.include(">Farheen</span>");
        expect(html).to.include('<button class="btn" type="button">Log out</button>');
        expect(html).to.include('href="#notes"');
        expect(html).to.include('href="#new-note"');
    });
});
