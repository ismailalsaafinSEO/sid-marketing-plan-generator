import { describe, expect, it } from "vitest";
import { averageOrderValue, contributionMargin, conversionRate, roas } from "../engine/financialMetrics";

describe("financial metrics", () => {
  it("conversion rate = conversions / visitors × 100", () => {
    expect(conversionRate(30, 1500)).toBe(2);
  });
  it("conversion rate is unknown (null) when visitors are 0 or unknown — never divides by zero", () => {
    expect(conversionRate(5, 0)).toBeNull();
    expect(conversionRate(5, null)).toBeNull();
    expect(conversionRate(null, 100)).toBeNull();
  });
  it("AOV = revenue / orders", () => {
    expect(averageOrderValue(10000, 50)).toBe(200);
    expect(averageOrderValue(10000, 0)).toBeNull();
  });
  it("contribution margin = (price − cost) / price × 100", () => {
    expect(contributionMargin(200, 80)).toEqual({ contribution: 120, marginPct: 60 });
    expect(contributionMargin(null, 80)).toBeNull();
  });
  it("ROAS = revenue / spend", () => {
    expect(roas(4000, 1000)).toBe(4);
    expect(roas(4000, 0)).toBeNull();
  });
});
