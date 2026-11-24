import { describe, expect, it } from "vitest";
import { buildMarketingPlan } from "../engine";
import { makeForm } from "./fixtures";

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe("budget reconciliation", () => {
  it("monthly budget: total = monthly × months, allocations sum exactly, percentages = 100%", () => {
    const plan = buildMarketingPlan(makeForm({ budget: { amount: "3333.33", period: "monthly", months: "3" } }));
    const b = plan.budget;
    expect(b.totalMinor).toBe(333333 * 3);
    expect(sum(b.categories.map((c) => c.totalMinor))).toBe(b.totalMinor);
    expect(sum(b.categories.map((c) => c.percentBp))).toBe(10000);
    b.monthTotalsMinor.forEach((mt, i) => expect(sum(b.categories.map((c) => c.monthlyMinor[i] ?? 0))).toBe(mt));
  });
  it("total budget is used exactly as entered, never multiplied", () => {
    const plan = buildMarketingPlan(makeForm({ budget: { amount: "10000", period: "total", months: "7" } }));
    expect(plan.budget.totalMinor).toBe(1000000);
    expect(sum(plan.budget.monthTotalsMinor)).toBe(1000000);
    expect(sum(plan.budget.categories.map((c) => c.totalMinor))).toBe(1000000);
  });
  it("paid campaign budgets never exceed the media allocation", () => {
    const plan = buildMarketingPlan(
      makeForm({ budget: { amount: "20000", period: "monthly", months: "6" }, current: { platforms: ["instagram", "facebook"], cms: "shopify" } }),
    );
    const campaigns = sum(plan.campaigns.map((c) => c.budgetMinor));
    expect(campaigns).toBe(plan.budget.mediaMinor);
    expect(campaigns).toBeLessThanOrEqual(plan.budget.totalMinor);
  });
});

describe("scenarios", () => {
  it("zero budget local business without website: no paid channels and no money allocated", () => {
    const plan = buildMarketingPlan(
      makeForm({
        business: { activity: "local", targetMarkets: ["الرياض"] },
        budget: { amount: "0" },
        current: { cms: "none", platforms: ["instagram", "snapchat"] },
      }),
    );
    expect(plan.budget.isZero).toBe(true);
    expect(plan.budget.categories).toHaveLength(0);
    expect(plan.channels.some((c) => c.kind === "paid")).toBe(false);
    expect(plan.channels.some((c) => c.id === "seo")).toBe(false);
    expect(plan.campaigns.every((c) => c.budgetMinor === 0)).toBe(true);
  });
  it("unknown metrics are reported as missing, not zero", () => {
    const plan = buildMarketingPlan(makeForm());
    const cr = plan.metrics.find((m) => m.label === "معدل التحويل الحالي");
    expect(cr?.value).toBeNull();
    expect(cr?.display).toBe("بيانات غير كافية");
  });
  it("manual conversion rate is preserved and labelled as user-entered", () => {
    const plan = buildMarketingPlan(makeForm({ current: { conversionRate: "3.5", visitors: "1000", orders: "10" } }));
    const cr = plan.metrics.find((m) => m.label === "معدل التحويل الحالي");
    expect(cr?.value).toBe(3.5);
    expect(cr?.source).toBe("manual");
  });
  it("conversion is calculated from leads only when the definition is leads", () => {
    const purchases = buildMarketingPlan(makeForm({ current: { visitors: "1000", leads: "50" } }));
    expect(purchases.metrics.find((m) => m.label === "معدل التحويل الحالي")?.value).toBeNull();
    const leads = buildMarketingPlan(makeForm({ current: { visitors: "1000", leads: "50", conversionDefinition: "leads" } }));
    expect(leads.metrics.find((m) => m.label === "معدل التحويل الحالي")?.value).toBe(5);
  });
  it("only the user's selected social platforms appear in the content plan", () => {
    const plan = buildMarketingPlan(makeForm({ current: { platforms: ["linkedin"] } }));
    expect(new Set(plan.content.firstMonth.map((e) => e.platform))).toEqual(new Set(["LinkedIn"]));
  });
  it("12-month plan has a content schedule covering every month", () => {
    const plan = buildMarketingPlan(
      makeForm({ budget: { months: "12", amount: "5000" }, current: { platforms: ["instagram", "tiktok", "facebook", "x", "youtube"] } }),
    );
    const months = new Set(plan.content.laterMonths.map((r) => r.month));
    expect(months.size).toBe(11);
    expect(plan.content.firstMonth.length).toBeGreaterThan(0);
    expect(plan.schedule).toHaveLength(12);
  });
  it("B2B services with LinkedIn selects LinkedIn", () => {
    const plan = buildMarketingPlan(
      makeForm({
        business: { activity: "services", model: "B2B", stage: "mid" },
        budget: { months: "6", amount: "8000", executor: "team", teamSize: "3" },
        current: { platforms: ["linkedin"], cms: "wordpress" },
      }),
    );
    expect(plan.channels.map((c) => c.id)).toContain("linkedin");
    expect(plan.roles).toContain("متخصص SEO");
  });
  it("agency execution assigns the agency as responsible", () => {
    const plan = buildMarketingPlan(makeForm({ budget: { executor: "agency" } }));
    expect(plan.responsibilities.some((r) => r.responsible === "وكالة التسويق")).toBe(true);
  });
  it("flags a manual margin that conflicts with price and cost", () => {
    const f = makeForm();
    f.products.items[0] = { ...f.products.items[0]!, margin: "90" };
    const plan = buildMarketingPlan(f);
    expect(plan.productAnalysis[0]?.warning).toMatch(/يختلف/);
  });
});
