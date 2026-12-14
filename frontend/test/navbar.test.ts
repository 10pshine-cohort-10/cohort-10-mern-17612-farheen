import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import DashboardNavbar, {navbar_is_compact, note_count_label} from "../src/component/DashboardNavbar.tsx";

const render = () => renderToStaticMarkup(createElement(DashboardNavbar, {
    userName: "Farheen",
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

    it("places the username beside the logout button", () => {
        expect(render()).to.include('<div class="topbar-user"><span class="who" title="Farheen">Farheen</span><button');
    });

    it("compacts after scrolling beyond 80px", () => {
        expect(navbar_is_compact(80, false, false)).to.equal(false);
        expect(navbar_is_compact(81, false, false)).to.equal(true);
    });

    it("expands while hovered or focused", () => {
        expect(navbar_is_compact(81, true, false)).to.equal(false);
        expect(navbar_is_compact(81, false, true)).to.equal(false);
    });
});
