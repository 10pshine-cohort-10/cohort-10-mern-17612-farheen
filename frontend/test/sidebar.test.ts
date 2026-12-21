import {expect} from "chai";
import {createElement, type ComponentProps} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import Sidebar from "../src/component/Sidebar.tsx";
import {sort_options} from "../src/note_time.ts";

type SidebarProps = ComponentProps<typeof Sidebar>;
const render = (over: Partial<SidebarProps> = {}) => renderToStaticMarkup(createElement(Sidebar, {
    active: "all", onSelect: () => {}, sort: "updated-desc", onSort: () => {}, ...over,
} as SidebarProps));

describe("sidebar", () => {
    it("has All notes, Important, Timeline and Archive", () => {
        const html = render();
        for (const label of ["All notes", "Important", "Timeline", "Archive"]) expect(html).to.include(`<span class="side-label">${label}</span>`);
    });

    it("marks the active item", () => {
        expect(render({active: "important"})).to.match(/aria-current="page" title="Important"/);
        expect(render({active: "timeline"})).to.match(/aria-current="page" title="Timeline: your notes grouped by day[^"]*" aria-label="Timeline"/);
        expect(render({active: "all"}).match(/aria-current="page"/g)).to.have.length(1);
    });

    it("shows Archive as a working item", () => {
        expect(render()).to.include('title="Archive" aria-label="Archive"');
        expect(render()).not.to.include("coming soon");
        expect(render({active: "archive"})).to.match(/aria-current="page" title="Archive"/);
    });

    it("lists the shared sort options and marks the chosen one", () => {
        const html = render({sort: "created-asc"});
        for (const o of sort_options) expect(html).to.include(`>${o.label}</span>`);
        expect(html.match(/aria-pressed="true"/g)).to.have.length(1);
        expect(html).to.include('aria-pressed="true"><span class="side-label">Oldest created</span>');
    });
});
