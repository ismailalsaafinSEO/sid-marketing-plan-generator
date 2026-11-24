import { describe, expect, it } from "vitest";
import { largestRemainder } from "../engine/money";

describe("largestRemainder", () => {
  it("always sums exactly to the total", () => {
    const parts = largestRemainder(100000, [1, 1, 1]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(100000);
    expect(parts).toEqual([33334, 33333, 33333]);
  });
  it("returns zeros for a zero total", () => {
    expect(largestRemainder(0, [3, 2])).toEqual([0, 0]);
  });
  it("gives nothing to zero weights", () => {
    expect(largestRemainder(10, [0, 1, 0])).toEqual([0, 10, 0]);
  });
});
