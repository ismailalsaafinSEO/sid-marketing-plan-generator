import { channelIsSocial } from "./channelSelection";
import { largestRemainder, toMinor } from "./money";
import type {
  BudgetCategory,
  BudgetCategoryId,
  BudgetResult,
  ChannelRecommendation,
  PlanInput,
  ProductAnalysis,
} from "./types";

const CATEGORY_META: Record<BudgetCategoryId, { label: string; kind: BudgetCategory["kind"] }> = {
  media_google: { label: "إنفاق إعلاني — Google Ads", kind: "media" },
  media_meta: { label: "إنفاق إعلاني — Meta Ads", kind: "media" },
  media_retargeting: { label: "إنفاق إعلاني — إعادة الاستهداف", kind: "media" },
  seo_content: { label: "SEO والمحتوى", kind: "execution" },
  local: { label: "الظهور المحلي والتقييمات", kind: "execution" },
  social_production: { label: "إنتاج وإدارة محتوى التواصل الاجتماعي", kind: "execution" },
  creative: { label: "الإنتاج الإبداعي (تصاميم وفيديو)", kind: "execution" },
  email: { label: "التسويق عبر البريد", kind: "tools" },
  analytics: { label: "التحليلات وأدوات التتبع", kind: "tools" },
  testing: { label: "الاختبار والتحسين", kind: "execution" },
};

export const MEDIA_CATEGORY_FOR_CHANNEL: Partial<Record<string, BudgetCategoryId>> = {
  google_ads: "media_google",
  meta_ads: "media_meta",
  retargeting: "media_retargeting",
};

/** Base weights per category, scaled by channel scores. Normalized later, so only ratios matter. */
export function categoryWeights(
  input: PlanInput,
  channels: ChannelRecommendation[],
  products: ProductAnalysis[],
): { weights: Partial<Record<BudgetCategoryId, number>>; rationale: Partial<Record<BudgetCategoryId, string>> } {
  const w: Partial<Record<BudgetCategoryId, number>> = {};
  const r: Partial<Record<BudgetCategoryId, string>> = {};
  const byId = new Map(channels.map((c) => [c.id, c]));
  const top = [...products].sort((a, b) => a.rank - b.rank)[0];
  const weakEconomics = top !== undefined && top.contribution !== null && top.contribution <= 0;
  const paidFactor = weakEconomics ? 0.5 : 1;

  const google = byId.get("google_ads");
  if (google) {
    w.media_google = 1.0 * google.score * paidFactor;
    r.media_google = `قناة مدفوعة مختارة بدرجة ${google.score}/100 لاستهداف نية الشراء.`;
  }
  const meta = byId.get("meta_ads");
  if (meta) {
    w.media_meta = 1.0 * meta.score * paidFactor;
    r.media_meta = `قناة مدفوعة مختارة بدرجة ${meta.score}/100 للوصول والتحويل.`;
  }
  const rt = byId.get("retargeting");
  if (rt) {
    w.media_retargeting = 0.45 * rt.score * paidFactor;
    r.media_retargeting = "حصة أصغر لاستعادة المهتمين؛ تزداد فعاليتها مع نمو الجمهور.";
  }
  const seo = byId.get("seo");
  const content = byId.get("content");
  if (seo || content) {
    w.seo_content = 0.5 * (seo?.score ?? 0) + 0.35 * (content?.score ?? 0);
    r.seo_content = "بناء أصول محتوى تراكمية تقلل الاعتماد على الإعلانات مستقبلًا.";
  }
  const local = byId.get("local_seo");
  if (local) {
    w.local = 0.15 * local.score;
    r.local = "تكلفة منخفضة لتصوير وتحديث الملف التجاري وإدارة التقييمات.";
  }
  const socials = channels.filter((c) => channelIsSocial(c.id));
  if (socials.length) {
    const avg = socials.reduce((s, c) => s + c.score, 0) / socials.length;
    const execFactor = input.budget.executor === "owner" ? 0.8 : 1;
    w.social_production = 0.4 * avg * (1 + 0.15 * (socials.length - 1)) * execFactor;
    r.social_production = `إنتاج وجدولة المحتوى على ${socials.length} ${socials.length === 1 ? "منصة" : "منصات"} مختارة.`;
  }
  const hasPaid = Boolean(google || meta || rt);
  const hasVideo = channels.some((c) => ["tiktok", "youtube", "snapchat"].includes(c.id));
  if (hasPaid || hasVideo) {
    w.creative = hasPaid ? 18 : 10;
    r.creative = hasPaid ? "الإعلانات تحتاج إبداعات متجددة لتجنب إرهاق الجمهور." : "منصات الفيديو تتطلب إنتاجًا مرئيًا منتظمًا.";
  }
  const email = byId.get("email");
  if (email) {
    w.email = 0.18 * email.score;
    r.email = "أداة إرسال وتصميم قوالب لرعاية العملاء الحاليين والمحتملين.";
  }
  w.analytics = 4.8 + (input.current.analytics.length === 0 ? 3.6 : 0);
  r.analytics =
    input.current.analytics.length === 0
      ? "لا توجد أدوات قياس حاليًا؛ حصة أكبر لإعدادها في الشهر الأول."
      : "صيانة التتبع والتقارير الشهرية.";
  if (hasPaid) {
    w.testing = 6;
    r.testing = "اختبارات A/B للإعلانات وصفحات الهبوط.";
  }
  return { weights: w, rationale: r };
}

/** Month-specific modifiers: month 1 front-loads tracking and creative while media runs a learning phase. */
function monthModifier(id: BudgetCategoryId, monthIndex: number, months: number): number {
  if (months === 1 || monthIndex > 0) return 1;
  if (id === "analytics") return 2.5;
  if (id === "creative") return 1.5;
  if (id === "media_google" || id === "media_meta") return 0.7;
  if (id === "media_retargeting") return 0.5;
  return 1;
}

export function allocateBudget(
  input: PlanInput,
  channels: ChannelRecommendation[],
  products: ProductAnalysis[],
): BudgetResult {
  const { amount, period, months, currency } = input.budget;
  const inputMinor = toMinor(amount);
  const monthTotals =
    period === "monthly" ? Array.from({ length: months }, () => inputMinor) : largestRemainder(inputMinor, Array(months).fill(1));
  const totalMinor = monthTotals.reduce((a, b) => a + b, 0);
  const notes: string[] = [];

  if (totalMinor <= 0) {
    return {
      currency,
      period,
      months,
      inputAmountMinor: inputMinor,
      totalMinor: 0,
      monthlyAverageMinor: 0,
      monthTotalsMinor: monthTotals.map(() => 0),
      categories: [],
      mediaMinor: 0,
      executionMinor: 0,
      toolsMinor: 0,
      isZero: true,
      notes: [
        "الميزانية صفر: لم يُخصص أي مبلغ للإعلانات المدفوعة أو الخدمات.",
        "الخطة تعتمد على الجهد الذاتي والأدوات ذات الخطط المجانية. بعض الأدوات مجانية بحدود معينة وقد تحتاج اشتراكًا لاحقًا عند التوسع.",
      ],
      zeroCostActions: zeroCostActions(input, channels),
    };
  }

  const { weights, rationale } = categoryWeights(input, channels, products);
  const ids = (Object.keys(weights) as BudgetCategoryId[]).filter((k) => (weights[k] ?? 0) > 0);
  const monthly: Record<string, number[]> = {};
  ids.forEach((id) => (monthly[id] = []));
  monthTotals.forEach((mt, mi) => {
    const ws = ids.map((id) => (weights[id] ?? 0) * monthModifier(id, mi, months));
    const split = largestRemainder(mt, ws);
    ids.forEach((id, k) => monthly[id]!.push(split[k] ?? 0));
  });
  const totals = ids.map((id) => monthly[id]!.reduce((a, b) => a + b, 0));
  const bps = largestRemainder(10000, totals);
  const categories: BudgetCategory[] = ids
    .map((id, k) => ({
      id,
      label: CATEGORY_META[id].label,
      kind: CATEGORY_META[id].kind,
      totalMinor: totals[k] ?? 0,
      percentBp: bps[k] ?? 0,
      monthlyMinor: monthly[id]!,
      rationale: rationale[id] ?? "",
    }))
    .sort((a, b) => b.totalMinor - a.totalMinor);

  const sumKind = (k: BudgetCategory["kind"]) =>
    categories.filter((c) => c.kind === k).reduce((s, c) => s + c.totalMinor, 0);

  if (period === "monthly") notes.push(`الميزانية الإجمالية = الميزانية الشهرية × ${months} شهر.`);
  else notes.push(`الميزانية المُدخلة إجمالية لكامل الخطة؛ المتوسط الشهري = الإجمالي ÷ ${months}.`);
  if (months > 1) notes.push("الشهر الأول يخصص حصة أكبر للتتبع والإبداعات بينما تعمل الإعلانات بمرحلة تعلم.");
  notes.push("نفترض أن الميزانية تشمل الإنفاق الإعلاني وتكاليف التنفيذ والأدوات معًا ولا تتجاوزها.");
  if (input.budget.executor === "agency")
    notes.push("أتعاب الوكالة تُغطّى من بنود التنفيذ؛ راجع العقد للتأكد من عدم وجود رسوم خارج الميزانية.");
  const top = [...products].sort((a, b) => a.rank - b.rank)[0];
  if (top && top.contribution !== null && top.contribution <= 0)
    notes.push("خُفّضت حصة الإعلانات لأن العرض الأعلى أولوية بهامش مساهمة غير إيجابي.");

  return {
    currency,
    period,
    months,
    inputAmountMinor: inputMinor,
    totalMinor,
    monthlyAverageMinor: Math.floor(totalMinor / months),
    monthTotalsMinor: monthTotals,
    categories,
    mediaMinor: sumKind("media"),
    executionMinor: sumKind("execution"),
    toolsMinor: sumKind("tools"),
    isZero: false,
    notes,
    zeroCostActions: [],
  };
}

function zeroCostActions(input: PlanInput, channels: ChannelRecommendation[]) {
  const out: { action: string; costNote: string }[] = [];
  const ids = new Set(channels.map((c) => c.id));
  if (ids.has("local_seo")) out.push({ action: "إنشاء وتحسين Google Business Profile", costNote: "مجاني" });
  channels
    .filter((c) => channelIsSocial(c.id))
    .forEach((c) => out.push({ action: `نشر منتظم على ${c.label}`, costNote: "مجاني — يتطلب وقتًا وجهدًا" }));
  out.push({ action: "جدولة المحتوى", costNote: "أدوات المنصات الأصلية مجانية (مثل Meta Business Suite)" });
  if (input.business.hasWebsite)
    out.push({ action: "تفعيل Google Analytics 4 وSearch Console", costNote: "مجاني" });
  if (ids.has("email")) out.push({ action: "نشرة بريدية", costNote: "خطط مجانية محدودة بعدد المشتركين" });
  if (ids.has("whatsapp")) out.push({ action: "WhatsApp Business وكتالوج المنتجات", costNote: "التطبيق مجاني" });
  out.push({ action: "طلب تقييمات من العملاء الحقيقيين", costNote: "مجاني" });
  out.push({ action: "تصميم المحتوى", costNote: "أدوات تصميم بخطط مجانية محدودة" });
  return out;
}
