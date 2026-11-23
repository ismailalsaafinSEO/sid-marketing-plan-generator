import { toMinor } from "./money";
import type { BudgetTier, Diagnosis, PlanInput, ProductAnalysis } from "./types";

/**
 * Monthly budget tiers per currency. These are planning assumptions used to decide how many paid
 * channels a budget can support — configurable, not market benchmarks. No currency conversion.
 */
export const BUDGET_TIER_THRESHOLDS: Record<string, { low: number; medium: number }> = {
  SAR: { low: 3000, medium: 15000 },
  AED: { low: 3000, medium: 15000 },
  USD: { low: 800, medium: 4000 },
  EUR: { low: 800, medium: 4000 },
};

export function monthlyBudget(input: PlanInput): number {
  const b = input.budget;
  return b.period === "monthly" ? b.amount : b.amount / b.months;
}

export function budgetTier(input: PlanInput): { tier: BudgetTier; note: string } {
  const monthly = monthlyBudget(input);
  if (toMinor(input.budget.amount) <= 0) return { tier: "zero", note: "ميزانية صفرية — خطة عضوية بالكامل" };
  const th = BUDGET_TIER_THRESHOLDS[input.budget.currency.code];
  if (!th) {
    return {
      tier: "medium",
      note: "تعذّر تصنيف مستوى الميزانية لعملة غير مدرجة؛ افتُرض مستوى متوسط لأغراض التخطيط فقط.",
    };
  }
  const tier: BudgetTier = monthly < th.low ? "low" : monthly < th.medium ? "medium" : "high";
  const names = { low: "محدودة", medium: "متوسطة", high: "مرتفعة", zero: "صفرية" };
  return {
    tier,
    note: `ميزانية شهرية ${names[tier]} وفق حدود تخطيطية قابلة للتعديل (أقل من ${th.low} محدودة، أقل من ${th.medium} متوسطة، بعملة ${input.budget.currency.code}).`,
  };
}

const STAGE_TEXT: Record<string, string> = {
  building: "مشروع قيد الإنشاء",
  new: "مشروع جديد",
  mid: "مشروع في مرحلة متوسطة",
  old: "مشروع قائم منذ فترة",
};

export function diagnoseBusiness(input: PlanInput, products: ProductAnalysis[]): Diagnosis {
  const { business: b, current: c, budget } = input;
  const tier = budgetTier(input);
  const hasHistory = [c.visitors, c.orders, c.leads, c.revenue, c.conversionRateManual].some((x) => x !== null);
  const markets = b.markets.join("، ");
  const classification = `${STAGE_TEXT[b.stage] ?? "مشروع"} — ${b.activityLabel} — نموذج ${b.model} — ${b.markets.length > 1 ? "أسواق متعددة" : "سوق واحد"}`;

  const overview: string[] = [];
  overview.push(
    `${b.name} ${STAGE_TEXT[b.stage] ?? "مشروع"} (حسب تصنيف صاحب المشروع) يعمل في مجال ${b.activityLabel} بنموذج ${b.model === "B2B" ? "البيع للشركات (B2B)" : "البيع للأفراد (B2C)"}، ويستهدف: ${markets}.`,
  );
  const offer = products.map((p) => p.name).slice(0, 5).join("، ");
  overview.push(
    `يقدّم المشروع ${products.length} ${products.length === 1 ? "عرضًا" : "عروض"} رئيسية${offer ? `: ${offer}` : ""}، ويحل مشكلة أساسية للعميل: «${input.audience.problem}».`,
  );
  overview.push(
    b.hasWebsite
      ? `يمتلك المشروع موقعًا إلكترونيًا${b.website ? ` (${b.website.replace(/^https?:\/\//, "")})` : ""}${c.cms !== "none" ? ` على منصة ${c.cms}` : ""}. الرابط معلوماتي فقط ولم يتم فحص الموقع آليًا.`
      : "لا يمتلك المشروع موقعًا إلكترونيًا حاليًا، لذا تعتمد الخطة على المنصات الاجتماعية والقنوات المحلية مع إدراج إنشاء صفحة هبوط كمتطلب لاحق.",
  );
  overview.push(
    hasHistory
      ? "تتوفر بعض بيانات الأداء التاريخية وتم استخدامها كخط أساس حيثما أمكن."
      : "لا تتوفر بيانات أداء تاريخية؛ ستُبنى خطوط الأساس خلال الشهر الأول من التنفيذ بدلًا من افتراض أرقام.",
  );

  const challenges: string[] = [];
  if (b.stage === "building" || b.stage === "new")
    challenges.push("بناء الوعي بالعلامة والثقة لدى جمهور لم يتعرف على المشروع بعد.");
  if (!b.hasWebsite) challenges.push("غياب موقع إلكتروني يحدّ من الإعلانات البحثية وقياس التحويلات.");
  if (c.analytics.length === 0) challenges.push("عدم وجود أدوات قياس يمنع معرفة مصدر المبيعات وتحسين الإنفاق.");
  if (!hasHistory) challenges.push("غياب البيانات التاريخية يجعل المستهدفات تقديرية حتى يتم القياس الفعلي.");
  if (tier.tier === "zero") challenges.push("الاعتماد الكامل على النمو العضوي يتطلب انتظامًا ووقتًا أطول للنتائج.");
  if (tier.tier === "low") challenges.push("ميزانية محدودة تتطلب التركيز على قناة مدفوعة واحدة كحد أقصى.");
  if (budget.executor === "owner" && (budget.teamSize ?? 1) <= 1)
    challenges.push("تنفيذ الخطة بواسطة شخص واحد يتطلب حمل عمل واقعيًا وتركيزًا على عدد محدود من القنوات.");
  if (input.competition.competitors.some((x) => x.price === "cheaper"))
    challenges.push("وجود منافسين بأسعار أقل يتطلب إبراز القيمة بدل المنافسة السعرية المباشرة.");
  if (b.model === "B2B") challenges.push("دورة قرار شراء أطول تتطلب رعاية العملاء المحتملين ومحتوى يبني المصداقية.");
  if (b.markets.length > 2) challenges.push("تعدد الأسواق يتطلب تكييف الرسائل والإعلانات لكل سوق.");
  if (products.some((p) => p.contribution !== null && p.contribution <= 0))
    challenges.push("بعض العروض بهامش مساهمة صفري أو سالب، مما يجعل الترويج المدفوع لها غير مجدٍ.");

  return { classification, overview, challenges, budgetTier: tier.tier, budgetTierNote: tier.note, hasHistory };
}
