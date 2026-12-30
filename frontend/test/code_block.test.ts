import {expect} from "chai";
import {drop_spare_line} from "../src/rich_text.ts";

describe("code block: the spare line under it", () => {
    it("is not saved when nothing was typed on it", () => {
        expect(drop_spare_line("<pre>a = 1</pre><div><br></div>")).to.equal("<pre>a = 1</pre>");
    });

    it("keeps text under the code, and blank lines anywhere else", () => {
        for (const html of ["<pre>a</pre><div>after</div>", "<pre>a</pre><div><br></div><div>after</div>", "hi<div><br></div>"]) {
            expect(drop_spare_line(html)).to.equal(html);
        }
    });
});
