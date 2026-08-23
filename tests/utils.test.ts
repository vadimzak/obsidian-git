import { describe, expect, it } from "vitest";
import { didPullFail } from "../src/utils";

describe("didPullFail", () => {
    it("treats false as a failed pull", () => {
        expect(didPullFail(false)).toBe(true);
    });

    it("treats 0 pulled files (up to date) as success, not failure", () => {
        expect(didPullFail(0)).toBe(false);
    });

    it("treats a positive pulled-file count as success", () => {
        expect(didPullFail(3)).toBe(false);
    });
});
