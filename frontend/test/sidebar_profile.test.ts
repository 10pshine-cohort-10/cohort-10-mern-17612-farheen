import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import Sidebar, {initial} from "../src/component/Sidebar.tsx";

const render = (collapsed = false, userName = "Farheen Imam") => renderToStaticMarkup(createElement(Sidebar, {
    active: "all", onSelect: () => {}, sort: "updated-desc", onSort: () => {}, collapsed, onToggle: () => {},
    userName, onLogout: () => {},
}));

describe("sidebar profile", () => {
    it("shows the initial, the name and Log out at the bottom", () => {
        const html = render();
        expect(html).to.include('<span class="avatar" aria-hidden="true">F</span>');
        expect(html).to.include('title="Farheen Imam">Farheen Imam</span>');
        expect(html).to.include('aria-label="Log out"');
        // the profile is the last thing in the sidebar
        expect(html.lastIndexOf("side-profile")).to.be.greaterThan(html.lastIndexOf("side-sort"));
    });

    it("keeps Log out reachable when minimized", () => {
        expect(render(true)).to.include('aria-label="Log out"');
    });

    it("makes the initial from any name", () => {
        expect(initial("farheen")).to.equal("F");
        expect(initial("  ali ")).to.equal("A");
        expect(initial("فرحین")).to.equal("ف");
        expect(initial("😀 smile")).to.equal("😀");
        expect(initial("")).to.equal("?");
    });

    it("has no profile block without a log out handler", () => {
        const html = renderToStaticMarkup(createElement(Sidebar, {active: "all", onSelect: () => {}, sort: "updated-desc", onSort: () => {}}));
        expect(html).not.to.include("side-profile");
    });
});
