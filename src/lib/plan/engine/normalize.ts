import {
  ACTIVITY_OPTIONS,
  ADVANTAGE_OPTIONS,
  CURRENCY_OPTIONS,
  EXECUTOR_OPTIONS,
  METRIC_OPTIONS,
  POWER_OPTIONS,
  STAGE_OPTIONS,
  labelOf,
} from "../options";
import { parseNum, type PlanFormValues } from "../schema";
import type { PlanInput } from "./types";

const t = (s: string): string | null => {
  const v = s.trim().replace(/\s+/g, " ");
  return v === "" ? null : v;
};

/** Splits free text into list items (new lines, Arabic/Latin commas, semicolons, bullets). */
export function splitList(s: string | null | undefined): string[] {
  if (!s) return [];
  return s
    .split(/[\n\r،,؛;•]+|\s-\s/)
    .map((x) => x.replace(/^[\s\-–*·\d.)]+/, "").trim())
    .filter((x) => x.length > 1);
}

export function normalizeInput(v: PlanFormValues): PlanInput {
  const website = t(v.business.website);
  const months = Math.min(12, Math.max(1, Math.round(Number(v.budget.months) || 1)));
  const currencyCode =
    v.budget.currency === "other" ? v.budget.currencyOther.trim().toUpperCase() || "—" : v.budget.currency;
  const analytics = v.current.analytics.includes("none") ? [] : v.current.analytics;

  return {
    business: {
      name: v.business.name.trim(),
      activity: v.business.activity,
      activityLabel:
        v.business.activity === "other"
          ? v.business.activityOther.trim() || "أخرى"
          : labelOf(ACTIVITY_OPTIONS, v.business.activity).replace(/\s*\(.*\)$/, ""),
      markets: v.business.targetMarkets.map((m) => m.trim()).filter(Boolean),
      website: website ? (/^https?:\/\//i.test(website) ? website : `https://${website}`) : null,
      hasWebsite: website !== null || v.current.cms !== "none",
      stage: v.business.stage,
      stageLabel: labelOf(STAGE_OPTIONS, v.business.stage),
      model: v.business.model,
    },
    objectives: {
      description: v.objectives.description.trim(),
      measurable: t(v.objectives.measurable),
      baseline: t(v.objectives.baseline),
      deadline: t(v.objectives.deadline),
      durationMonths: parseNum(v.objectives.durationMonths),
      targets: v.objectives.targets.map((x) => {
        const opt = METRIC_OPTIONS.find((o) => o.value === x.metric);
        return {
          metric: x.metric,
          label: x.metric === "custom" ? x.customLabel.trim() : (opt?.label ?? x.metric),
          current: parseNum(x.current),
          target: parseNum(x.target),
          unit: x.unit.trim() || (x.metric === "revenue" ? currencyCode : (opt?.unit ?? "")),
          deadline: t(x.deadline),
        };
      }),
    },
    audience: {
      ageMin: parseNum(v.audience.ageMin),
      ageMax: parseNum(v.audience.ageMax),
      locations: t(v.audience.locations),
      gender: v.audience.gender,
      interests: splitList(v.audience.interests),
      purchasingPower: v.audience.purchasingPower,
      purchasingPowerLabel:
        v.audience.purchasingPower === "custom"
          ? v.audience.purchasingPowerCustom.trim()
          : labelOf(POWER_OPTIONS, v.audience.purchasingPower),
      problem: v.audience.problem.trim(),
      buyReason: t(v.audience.buyReason),
      decisionProcess: t(v.audience.decisionProcess),
    },
    competition: {
      competitors: v.competition.competitors.map((c) => ({
        name: c.name.trim(),
        website: t(c.website),
        price: c.price,
        strengths: splitList(c.strengths),
        weaknesses: splitList(c.weaknesses),
        topProducts: t(c.topProducts),
        advantage: c.advantage,
        advantageLabel:
          c.advantage === "other" ? c.advantageOther.trim() || "أخرى" : labelOf(ADVANTAGE_OPTIONS, c.advantage),
      })),
      strengths: splitList(v.competition.strengths),
      weaknesses: splitList(v.competition.weaknesses),
      opportunities: splitList(v.competition.opportunities),
      threats: splitList(v.competition.threats),
    },
    budget: {
      amount: parseNum(v.budget.amount) ?? 0,
      currency: {
        code: currencyCode,
        label:
          v.budget.currency === "other"
            ? currencyCode
            : labelOf(CURRENCY_OPTIONS, v.budget.currency).replace(/\s*\(.*\)$/, ""),
      },
      period: v.budget.period,
      months,
      startDate: v.budget.startDate,
      executor: v.budget.executor,
      executorLabel: labelOf(EXECUTOR_OPTIONS, v.budget.executor),
      teamSize: parseNum(v.budget.teamSize),
      internalCapabilities: t(v.budget.internalCapabilities),
      productionCapabilities: t(v.budget.productionCapabilities),
      existingAssets: t(v.budget.existingAssets),
    },
    current: {
      seo: v.current.seo,
      googleAds: v.current.googleAds === "yes",
      metaAds: v.current.metaAds === "yes",
      cms: v.current.cms,
      analytics,
      visitors: parseNum(v.current.visitors),
      orders: parseNum(v.current.orders),
      leads: parseNum(v.current.leads),
      revenue: parseNum(v.current.revenue),
      conversionDefinition: v.current.conversionDefinition,
      conversionRateManual: parseNum(v.current.conversionRate),
      aovManual: parseNum(v.current.aov),
      emailList: v.current.emailList === "yes",
      emailListSize: parseNum(v.current.emailListSize),
      customerDb: v.current.customerDb === "yes",
      bestChannels: t(v.current.bestChannels),
      platforms: [...new Set(v.current.platforms)],
      otherPlatform: t(v.current.otherPlatform),
    },
    products: v.products.items.map((p) => ({
      name: p.name.trim(),
      price: parseNum(p.price),
      cost: parseNum(p.cost),
      margin: parseNum(p.margin),
      seasonality: t(p.seasonality),
      priority: p.priority,
    })),
  };
}

export const ARABIC_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

/** Date helpers on plain YYYY-MM-DD strings in UTC (no time-zone drift). */
export function parseISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
}
export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
export function addDays(s: string, days: number): string {
  const d = parseISODate(s);
  d.setUTCDate(d.getUTCDate() + days);
  return isoDate(d);
}
export function addMonths(s: string, months: number): string {
  const d = parseISODate(s);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return isoDate(d);
}
export function dayName(s: string): string {
  return ARABIC_DAYS[parseISODate(s).getUTCDay()] ?? "";
}
