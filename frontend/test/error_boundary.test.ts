import {expect} from "chai";
import {renderToStaticMarkup} from "react-dom/server";
import ErrorBoundary from "../src/component/ErrorBoundary.tsx";

describe("crash page", () => {
    const boundary = () => new ErrorBoundary({children: "the app"});

    it("shows the app while nothing is wrong", () => {
        expect(boundary().render()).to.equal("the app");
    });

    it("shows a message and Reload after a crash, not a blank page", () => {
        const b = boundary();
        b.state = ErrorBoundary.getDerivedStateFromError();
        const html = renderToStaticMarkup(b.render());
        expect(html).to.include('role="alert"');
        expect(html).to.include("Something went wrong");
        expect(html).to.include(">Reload</button>");
    });
});
