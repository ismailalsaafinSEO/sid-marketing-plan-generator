import { formatMoney, formatNumber, formatPercent, toMinor } from "./money";
import type { MetricValue, PlanInput, ProductAnalysis, ProductInput } from "./types";

export const INSUFFICIENT = "بيانات غير كافية";

/** Conversion Rate = Conversions / Visitors × 100. Null when data is missing or visitors = 0. */
export function conversionRate(conversions: number | null, visitors: number | null): number | null {
  if (conversions === null || visitors === null || visitors <= 0) return null;
  return (conversions / visitors) * 100;
}

/** Average Order Value = Revenue / Orders. */
export function averageOrderValue(revenue: number | null, orders: number | null): number | null {
  if (revenue === null || orders === null || orders <= 0) return null;
  return revenue / orders;
}

/** Customer Acquisition Cost = Acquisition Cost / New Customers. */
export function customerAcquisitionCost(cost: number | null, newCustomers: number | null): number | null {
  if (cost === null || newCustomers === null || newCustomers <= 0) return null;
  return cost / newCustomers;
}

/** ROAS = Attributed Advertising Revenue / Advertising Spend. */
export function roas(revenue: number | null, spend: number | null): number | null {
  if (revenue === null || spend === null || spend <= 0) return null;
  return revenue / spend;
}

/** Contribution = price − variable cost; margin % = contribution ÷ price × 100. */
export function contributionMargin(
  price: number | null,
  cost: number | null,
): { contribution: number; marginPct: number } | null {
  if (price === null || cost === null || price <= 0) return null;
  const contribution = price - cost;
  return { contribution, marginPct: (contribution / price) * 100 };
}

const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 } as const;

export function analyzeProducts(products: ProductInput[]): ProductAnalysis[] {
  const analyzed = products.map((p) => {
    const cm = contributionMargin(p.price, p.cost);
    let warning: string | null = null;
    let effectiveMargin: number | null = null;
    let marginSource: ProductAnalysis["marginSource"] = "missing";
    if (cm) {
      effectiveMargin = cm.marginPct;
      marginSource = "calculated";
      if (p.margin !== null && Math.abs(p.margin - cm.marginPct) > 2) {
        warning = `هامش الربح المُدخل (${formatPercent(p.margin)}) يختلف عن الهامش المحسوب من السعر والتكلفة (${formatPercent(cm.marginPct)}). اعتمدت الخطة القيمة المحسوبة.`;
      }
      if (cm.contribution <= 0) {
        warning = `${warning ? warning + " " : ""}المساهمة لكل عملية بيع صفر أو سالبة؛ لا يُنصح بالترويج المدفوع لهذا العرض قبل مراجعة التسعير أو التكلفة.`;
      }
    } else if (p.margin !== null) {
      effectiveMargin = p.margin;
      marginSource = "manual";
    }
    const contribution =
      cm?.contribution ??
      (p.price !== null && p.margin !== null ? (p.price * p.margin) / 100 : null);
    const breakEven = effectiveMargin !== null && effectiveMargin > 0 ? 100 / effectiveMargin : null;
    const marginScore = effectiveMargin === null ? 1.5 : Math.max(0, Math.min(3, (effectiveMargin / 100) * 4));
    const negative = contribution !== null && contribution <= 0;
    const campaignScore = negative ? 0 : PRIORITY_WEIGHT[p.priority] * 0.6 + marginScore * 0.4;
    return {
      ...p,
      contribution,
      calcMargin: cm?.marginPct ?? null,
      effectiveMargin,
      marginSource,
      breakEvenRoas: breakEven,
      warning,
      campaignScore,
      rank: 0,
    } satisfies ProductAnalysis;
  });
  const order = [...analyzed].sort((a, b) => b.campaignScore - a.campaignScore);
  order.forEach((p, i) => (p.rank = i + 1));
  return analyzed;
}

/** Current-performance metrics; unknown values stay unknown and are labelled, never zero. */
export function currentMetrics(input: PlanInput): { metrics: MetricValue[]; warnings: string[] } {
  const c = input.current;
  const cur = input.budget.currency;
  const warnings: string[] = [];
  const metrics: MetricValue[] = [];

  const hist = (label: string, v: number | null, unit = ""): MetricValue => ({
    label,
    value: v,
    display: v === null ? "غير معروف" : `${formatNumber(v)}${unit ? " " + unit : ""}`,
    source: v === null ? "missing" : "historical",
    formula: "مُدخل من المستخدم",
    note: null,
  });
  metrics.push(hist("الزيارات الشهرية للموقع", c.visitors, "زيارة"));
  metrics.push(hist("الطلبات / المبيعات الشهرية", c.orders, "طلب"));
  metrics.push(hist("العملاء المحتملون شهريًا", c.leads, "عميل محتمل"));

  const conversions = c.conversionDefinition === "purchases" ? c.orders : c.leads;
  const calcCr = conversionRate(conversions, c.visitors);
  const defLabel = c.conversionDefinition === "purchases" ? "الطلبات" : "العملاء المحتملين";
  if (c.conversionRateManual !== null) {
    let note: string | null = "قيمة أدخلها المستخدم";
    if (calcCr !== null && Math.abs(calcCr - c.conversionRateManual) > 0.5) {
      note = `القيمة المحسوبة من ${defLabel} والزيارات = ${formatPercent(calcCr, 2)}`;
      warnings.push(
        `معدل التحويل المُدخل (${formatPercent(c.conversionRateManual, 2)}) يختلف عن المحسوب (${formatPercent(calcCr, 2)}). تم الاحتفاظ بقيمتك مع الإشارة للفرق.`,
      );
    }
    metrics.push({
      label: "معدل التحويل الحالي",
      value: c.conversionRateManual,
      display: formatPercent(c.conversionRateManual, 2),
      source: "manual",
      formula: "مُدخل من المستخدم",
      note,
    });
  } else if (calcCr !== null) {
    metrics.push({
      label: "معدل التحويل الحالي",
      value: calcCr,
      display: formatPercent(calcCr, 2),
      source: "calculated",
      formula: `${defLabel} ÷ الزيارات × 100`,
      note: null,
    });
  } else {
    metrics.push({
      label: "معدل التحويل الحالي",
      value: null,
      display: INSUFFICIENT,
      source: "missing",
      formula: "التحويلات ÷ الزيارات × 100",
      note: c.visitors === 0 ? "الزيارات صفر — لا يمكن القسمة على صفر" : null,
    });
  }

  const calcAov = averageOrderValue(c.revenue, c.orders);
  if (c.aovManual !== null) {
    let note: string | null = null;
    if (calcAov !== null && Math.abs(calcAov - c.aovManual) / Math.max(c.aovManual, 1) > 0.1) {
      note = `المحسوب من الإيراد ÷ الطلبات = ${formatMoney(toMinor(calcAov), cur)}`;
      warnings.push("متوسط قيمة الطلب المُدخل يختلف بأكثر من 10% عن القيمة المحسوبة من الإيرادات والطلبات.");
    }
    metrics.push({
      label: "متوسط قيمة الطلب (AOV)",
      value: c.aovManual,
      display: formatMoney(toMinor(c.aovManual), cur),
      source: "manual",
      formula: "مُدخل من المستخدم",
      note,
    });
  } else {
    metrics.push({
      label: "متوسط قيمة الطلب (AOV)",
      value: calcAov,
      display: calcAov === null ? INSUFFICIENT : formatMoney(toMinor(calcAov), cur),
      source: calcAov === null ? "missing" : "calculated",
      formula: "الإيرادات ÷ الطلبات",
      note: null,
    });
  }

  metrics.push({
    label: "تكلفة اكتساب العميل (CAC)",
    value: null,
    display: INSUFFICIENT,
    source: "missing",
    formula: "تكلفة الاكتساب ÷ العملاء الجدد",
    note: "تُحسب بعد أول شهر من تتبع الإنفاق والعملاء الجدد",
  });
  metrics.push({
    label: "العائد على الإنفاق الإعلاني (ROAS)",
    value: null,
    display: INSUFFICIENT,
    source: "missing",
    formula: "إيرادات الإعلانات المنسوبة ÷ الإنفاق الإعلاني",
    note: "لا توجد بيانات إعلانية تاريخية مُدخلة",
  });
  return { metrics, warnings };
}
