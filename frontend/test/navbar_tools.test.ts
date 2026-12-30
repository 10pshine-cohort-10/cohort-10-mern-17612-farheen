import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import DashboardNavbar from "../src/component/DashboardNavbar.tsx";
import {sort_options} from "../src/note_time.ts";

const render = (importantOnly = false) => renderToStaticMarkup(createElement(DashboardNavbar, {
    searchQuery: "", onSearchChange: () => {},
    sort: "title-asc", onSort: () => {}, importantOnly, onImportantOnly: () => {},
}));

describe("navbar with search, sort and filter only", () => {
    it("has no Notes or New note links and no user block", () => {
        const html = render();
        expect(html).not.to.include(">Notes</a>");
        expect(html).not.to.include(">New note</a>");
        expect(html).not.to.include("topbar-user");
        expect(html).not.to.include("Log out");
    });

    it("has the search, the shared sort list and the Important only filter", () => {
        const html = render(true);
        expect(html).to.include('aria-label="Search notes"');
        expect(html).to.include('aria-label="Sort notes"');
        for (const o of sort_options) expect(html).to.include(`value="${o.value}"`);
        expect(html).to.match(/<option value="title-asc" selected="">/);
        expect(html).to.include('aria-pressed="true">Important only</button>');
    });
});
