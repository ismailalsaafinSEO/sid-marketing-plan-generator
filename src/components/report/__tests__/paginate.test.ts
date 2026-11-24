import { describe, expect, it } from "vitest";
import { paginate, table, type Unit } from "../units";

describe("paginate", () => {
  it("repeats the table header when a table continues on a new page", () => {
    const units: Unit[] = [{ t: "h1", num: "1", text: "x" }, ...table("t", [{ label: "a", w: 1 }], [["1"], ["2"], ["3"], ["4"]])];
    // h1=20, thead=10, rows=30 each, space=5 ; cap 80
    const pages = paginate(units, [20, 10, 30, 30, 30, 30, 5], 80);
    expect(pages.length).toBeGreaterThan(1);
    expect(pages[1]![0]).toEqual({ index: 1, repeatHeader: true });
    const placed = pages.flat().filter((p) => !p.repeatHeader).map((p) => p.index);
    expect(placed).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
  it("keeps a heading with the next block", () => {
    const units: Unit[] = [{ t: "p", text: "a" }, { t: "h2", text: "b" }, { t: "p", text: "c" }];
    const pages = paginate(units, [60, 10, 30], 80);
    expect(pages[0]!.map((p) => p.index)).toEqual([0]);
    expect(pages[1]!.map((p) => p.index)).toEqual([1, 2]);
  });
  it("starts a new page at page breaks without blank pages", () => {
    const units: Unit[] = [{ t: "pagebreak" }, { t: "p", text: "a" }, { t: "pagebreak" }, { t: "pagebreak" }, { t: "p", text: "b" }];
    expect(paginate(units, [0, 10, 0, 0, 10], 100)).toHaveLength(2);
  });
});
