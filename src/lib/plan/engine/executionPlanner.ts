import type { Campaign, ChannelRecommendation, PlanInput, ResponsibilityRow, ScheduleRow } from "./types";
import { channelIsSocial } from "./channelSelection";

export type Task = "content" | "ads" | "analytics" | "seo" | "strategy" | "approval";

/** Maps tasks to role labels according to the selected execution model. No personal names. */
export function roleResolver(input: PlanInput): { responsible: (t: Task) => string; support: (t: Task) => string; roles: string[] } {
  const { executor, teamSize } = input.budget;
  if (executor === "owner") {
    return {
      responsible: () => "صاحب المشروع",
      support: (t) => (t === "ads" || t === "seo" ? "مستقل متخصص (اختياري)" : "—"),
      roles: ["صاحب المشروع"],
    };
  }
  if (executor === "agency") {
    return {
      responsible: (t) => (t === "approval" ? "صاحب المشروع" : "وكالة التسويق"),
      support: (t) => (t === "approval" ? "وكالة التسويق" : "صاحب المشروع (اعتماد ومعلومات)"),
      roles: ["وكالة التسويق", "صاحب المشروع"],
    };
  }
  const small = (teamSize ?? 2) <= 2;
  const map: Record<Task, string> = small
    ? { content: "مسؤول المحتوى", ads: "مدير الإعلانات", analytics: "مدير الإعلانات", seo: "مسؤول المحتوى", strategy: "صاحب المشروع", approval: "صاحب المشروع" }
    : { content: "مسؤول المحتوى", ads: "مدير الإعلانات", analytics: "محلل الأداء", seo: "متخصص SEO", strategy: "صاحب المشروع", approval: "صاحب المشروع" };
  const sup: Record<Task, string> = {
    content: "صاحب المشروع",
    ads: small ? "صاحب المشروع" : "محلل الأداء",
    analytics: "صاحب المشروع",
    seo: small ? "صاحب المشروع" : "مسؤول المحتوى",
    strategy: small ? "مدير الإعلانات" : "محلل الأداء",
    approval: "—",
  };
  return {
    responsible: (t) => map[t],
    support: (t) => sup[t],
    roles: [...new Set(Object.values(map))],
  };
}

const monthsRange = (a: number, b: number) => (a === b ? `الشهر ${a}` : `الشهر ${a}–${b}`);

export function buildResponsibilities(
  input: PlanInput,
  channels: ChannelRecommendation[],
  campaigns: Campaign[],
): ResponsibilityRow[] {
  const r = roleResolver(input);
  const m = input.budget.months;
  const rows: ResponsibilityRow[] = [];
  const hasPaid = channels.some((c) => c.kind === "paid");
  if (input.business.hasWebsite || hasPaid) {
    rows.push({
      activity: "إعداد أدوات القياس والتتبع (GA4 / Pixel / تتبع التحويلات)",
      responsible: r.responsible("analytics"),
      support: r.support("analytics"),
      deliverable: "تتبع مفعّل ومختبر + لوحة متابعة",
      period: "الشهر 1 (الأسبوع 1–2)",
      kpi: "اكتمال تتبع الأحداث الأساسية",
    });
  }
  rows.push({
    activity: "تحسين الحسابات والملفات التعريفية على المنصات المختارة",
    responsible: r.responsible("content"),
    support: r.support("content"),
    deliverable: "ملفات تعريف مكتملة بروابط وعبارات واضحة",
    period: "الشهر 1 (الأسبوع 1)",
    kpi: "اكتمال الملفات 100%",
  });
  rows.push({
    activity: "إعداد بنك المحتوى والتقويم الشهري",
    responsible: r.responsible("content"),
    support: r.support("content"),
    deliverable: "تقويم شهري معتمد وتصاميم جاهزة",
    period: `شهريًا (${monthsRange(1, m)})`,
    kpi: "نسبة الالتزام بالنشر",
  });
  channels.forEach((c) => {
    const social = channelIsSocial(c.id);
    const task = c.kind === "paid" ? "ads" : c.id === "seo" || c.id === "content" ? "seo" : "content";
    rows.push({
      activity: social ? `النشر وإدارة التفاعل على ${c.label}` : `تنفيذ وإدارة: ${c.label}`,
      responsible: r.responsible(task),
      support: r.support(task),
      deliverable: c.frequency,
      period: c.kind === "paid" ? monthsRange(1, m) : `مستمر (${monthsRange(1, m)})`,
      kpi: c.kpis.slice(0, 2).join("، "),
    });
  });
  campaigns.forEach((cp) => {
    rows.push({
      activity: `حملة: ${cp.name}`,
      responsible: cp.responsible,
      support: r.support(cp.isPaid ? "ads" : "content"),
      deliverable: "إعداد الحملة وتقرير أداء ختامي",
      period: cp.periodNote ?? monthsRange(cp.startMonth, cp.endMonth),
      kpi: cp.kpi,
    });
  });
  if (!input.business.hasWebsite) {
    rows.push({
      activity: "تقييم إنشاء موقع أو صفحة هبوط (متطلب لاحق)",
      responsible: r.responsible("strategy"),
      support: r.support("strategy"),
      deliverable: "قرار موثق ونطاق عمل مبدئي",
      period: m >= 3 ? "الشهر 2–3" : "بعد انتهاء الخطة",
      kpi: "اتخاذ القرار في الموعد",
    });
  }
  rows.push({
    activity: "تقرير الأداء الشهري وتحديث الخطة",
    responsible: r.responsible("analytics"),
    support: r.support("strategy"),
    deliverable: "تقرير شهري بالمؤشرات والقرارات",
    period: "نهاية كل شهر",
    kpi: "تسليم التقرير في موعده",
  });
  rows.push({
    activity: "اعتماد المحتوى والعروض والميزانية",
    responsible: r.responsible("approval"),
    support: r.support("approval"),
    deliverable: "موافقات موثقة",
    period: "أسبوعيًا",
    kpi: "زمن الاعتماد",
  });
  return rows;
}

export function buildSchedule(input: PlanInput, channels: ChannelRecommendation[], campaigns: Campaign[]): ScheduleRow[] {
  const r = roleResolver(input);
  const m = input.budget.months;
  const rows: ScheduleRow[] = [];
  const names = channels.map((c) => c.label).join("، ");
  const hasPaid = channels.some((c) => c.kind === "paid");
  for (let i = 1; i <= m; i++) {
    const active = campaigns.filter((c) => c.startMonth <= i && c.endMonth >= i).map((c) => c.name);
    let phase: string;
    let acts: string;
    let out: string;
    if (i === 1) {
      phase = "التأسيس";
      acts = [
        input.business.hasWebsite || hasPaid ? "إعداد التتبع والقياس" : "تحديد طريقة يدوية لتتبع مصادر العملاء",
        "تحسين الحسابات",
        "بنك محتوى الشهر الأول",
        "قياس خط الأساس",
        hasPaid ? "إطلاق الإعلانات بمرحلة تعلم" : "",
      ]
        .filter(Boolean)
        .join("، ");
      out = "بنية جاهزة وخط أساس موثق";
    } else if (i === m) {
      phase = "التقييم والتعزيز";
      acts = "مقارنة النتائج بالمستهدفات، تعزيز القنوات الأفضل، إعداد توصيات المرحلة التالية";
      out = "تقرير ختامي وخطة المرحلة التالية";
    } else if (m >= 6 && i === Math.ceil(m / 2)) {
      phase = "مراجعة منتصف الخطة";
      acts = "مراجعة أداء القنوات وإعادة توزيع الجهد والميزانية ضمن نفس الإجمالي";
      out = "قرارات تحسين موثقة";
    } else {
      phase = "التنفيذ والتحسين";
      acts = `نشر المحتوى على ${names}، تحسين أسبوعي حسب البيانات`;
      out = "تقرير أداء شهري";
    }
    if (active.length) acts += ` — الحملات النشطة: ${active.join("، ")}`;
    rows.push({ period: `الشهر ${i}`, phase, activities: acts, responsible: i === 1 ? r.responsible("analytics") : r.responsible("content"), output: out });
  }
  return rows;
}
