import {expect} from "chai";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import Sidebar from "../src/component/Sidebar.tsx";
import {read_collapsed, save_collapsed} from "../src/sidebar_state.ts";

const memory = () => {
    const data = new Map<string, string>();
    return {getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); }};
};
const broken = {
    getItem: (): string | null => { throw new Error("blocked"); },
    setItem: (): void => { throw new Error("blocked"); },
};

describe("sidebar minimize", () => {
    it("remembers minimized and expanded", () => {
        const store = memory();
        expect(read_collapsed(store)).to.equal(false);
        save_collapsed(true, store);
        expect(read_collapsed(store)).to.equal(true);
        save_collapsed(false, store);
        expect(read_collapsed(store)).to.equal(false);
    });

    it("starts expanded and does not crash when storage throws or is missing", () => {
        expect(read_collapsed(broken)).to.equal(false);
        expect(() => save_collapsed(true, broken)).not.to.throw();
        expect(read_collapsed(undefined)).to.equal(false);
        // a browser that blocks site data throws on just reading localStorage
        Object.defineProperty(globalThis, "localStorage", {configurable: true, get: () => { throw new Error("blocked"); }});
        try {
            expect(read_collapsed()).to.equal(false);
            expect(() => save_collapsed(true)).not.to.throw();
        }
        finally {
            Reflect.deleteProperty(globalThis, "localStorage");
        }
    });

    it("shows icons only when minimized, with the toggle and names still readable", () => {
        const props = {active: "all" as const, onSelect: () => {}, sort: "updated-desc" as const, onSort: () => {}, onToggle: () => {}};
        const open = renderToStaticMarkup(createElement(Sidebar, {...props, collapsed: false}));
        expect(open).to.include('class="sidebar"');
        expect(open).to.include('aria-expanded="true" aria-label="Minimize sidebar"');
        expect(open).to.include('aria-label="Sort"');
        const mini = renderToStaticMarkup(createElement(Sidebar, {...props, collapsed: true}));
        expect(mini).to.include('class="sidebar collapsed"');
        expect(mini).to.include('aria-expanded="false" aria-label="Expand sidebar"');
        expect(mini).to.include('aria-label="All notes"');
        expect(mini).not.to.include('aria-label="Sort"');
    });
});
