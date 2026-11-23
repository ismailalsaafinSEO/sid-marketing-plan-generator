import { formatNumber } from "./money";
import type { GoalType, ObjectiveRow, ObjectivesResult, PlanInput, SmartCheck } from "./types";
import type { MetricType } from "../options";

const METRIC_GOALS: Record<MetricType, GoalType[]> = {
  followers: ["awareness", "engagement"],
  engagement: ["engagement"],
  reach: ["awareness"],
  traffic: ["traffic"],
  leads: ["leads"],
  sales: ["sales"],
  revenue: ["sales"],
  conversion: ["sales"],
  ads: ["sales"],
  custom: [],
};

const KEYWORDS: { goal: GoalType; re: RegExp }[] = [
  { goal: "sales", re: /مبيع|بيع|طلبات|شراء|إيراد|ايراد|دخل|sales|revenue/i },
  { goal: "leads", re: /محتمل|استفسار|حجز|حجوزات|عملاء جدد|leads?|تسجيل/i },
  { goal: "awareness", re: /وعي|انتشار|وصول|شهرة|معرفة|ظهور|awareness|reach/i },
  { goal: "engagement", re: /تفاعل|متابع|مجتمع|engagement|followers/i },
  { goal: "traffic", re: /زيار|زوار|traffic|الموقع/i },
];

const MEASUREMENT: Record<MetricType, string> = {
  followers: "إحصاءات المنصة (Insights) — عدد المتابعين نهاية كل شهر",
  engagement: "إحصاءات المنصة — (التفاعلات ÷ الوصول) × 100",
  reach: "إحصاءات المنصة ومدير الإعلانات — الوصول ومرات الظهور",
  traffic: "Google Analytics 4 — الجلسات/المستخدمون حسب المصدر",
  leads: "نماذج الموقع أو CRM أو جدول متابعة — عدد العملاء المحتملين المؤهلين",
  sales: "نظام المتجر/نقطة البيع — عدد الطلبات المكتملة",
  revenue: "نظام المتجر/المحاسبة — صافي الإيرادات",
  conversion: "Google Analytics 4 — التحويلات ÷ الزيارات × 100",
  ads: "مدير الإعلانات — ROAS = الإيراد المنسوب ÷ الإنفاق، CPA = الإنفاق ÷ التحويلات",
  custom: "يحدد صاحب المشروع أداة القياس ومصدر البيانات",
};

export function inferGoalTypes(input: PlanInput): { goals: GoalType[]; inferred: boolean } {
  const set = new Set<GoalType>();
  input.objectives.targets.forEach((t) => METRIC_GOALS[t.metric].forEach((g) => set.add(g)));
  const text = `${input.objectives.description} ${input.objectives.measurable ?? ""}`;
  KEYWORDS.forEach((k) => {
    if (k.re.test(text)) set.add(k.goal);
  });
  if (set.size === 0) {
    set.add(input.business.model === "B2B" ? "leads" : "sales");
    set.add("awareness");
    return { goals: [...set], inferred: true };
  }
  return { goals: [...set], inferred: false };
}

export const GOAL_LABEL: Record<GoalType, string> = {
  awareness: "الوعي والانتشار",
  engagement: "التفاعل",
  traffic: "زيارات الموقع",
  leads: "العملاء المحتملين",
  sales: "المبيعات",
};

export function buildObjectives(input: PlanInput): ObjectivesResult {
  const o = input.objectives;
  const hasNumber = /\d|[\u0660-\u0669]/.test(`${o.measurable ?? ""} ${o.description}`);
  const anyTargetNumbers = o.targets.some((t) => t.target !== null);
  const smart: SmartCheck[] = [
    {
      key: "S",
      label: "محدد (Specific)",
      ok: o.description.length >= 15,
      note: o.description.length >= 15 ? "الهدف موصوف بوضوح." : "الوصف مختصر جدًا؛ حدّد ما الذي سيتغير ولمن.",
    },
    {
      key: "M",
      label: "قابل للقياس (Measurable)",
      ok: hasNumber || anyTargetNumbers,
      note: hasNumber || anyTargetNumbers ? "يوجد رقم مستهدف." : "لا يوجد رقم مستهدف؛ أضف قيمة رقمية قابلة للقياس.",
    },
    {
      key: "A",
      label: "قابل للتحقيق (Achievable)",
      ok: o.baseline !== null || o.targets.some((t) => t.current !== null),
      note:
        o.baseline !== null || o.targets.some((t) => t.current !== null)
          ? "يوجد خط أساس يسمح بتقييم واقعية الهدف."
          : "لا يوجد خط أساس؛ لا يمكن تقييم واقعية الهدف قبل القياس الأولي.",
    },
    {
      key: "R",
      label: "ذو صلة (Relevant)",
      ok: true,
      note: `مرتبط بنشاط ${input.business.activityLabel}؛ يؤكد صاحب المشروع ارتباطه بأولويات العمل.`,
    },
    {
      key: "T",
      label: "محدد بزمن (Time-bound)",
      ok: o.deadline !== null || o.durationMonths !== null,
      note:
        o.deadline !== null
          ? `الموعد المستهدف: ${o.deadline}.`
          : o.durationMonths !== null
            ? `مدة الهدف: ${o.durationMonths} شهر.`
            : "لم يُحدد موعد نهائي.",
    },
  ];
  const missing = smart.filter((s) => !s.ok).map((s) => s.label);

  const rows: ObjectiveRow[] = o.targets.map((t) => {
    const miss: string[] = [];
    if (t.current === null) miss.push("خط الأساس");
    if (t.target === null) miss.push("القيمة المستهدفة");
    if (t.deadline === null) miss.push("الموعد");
    let change = "—";
    if (t.current !== null && t.target !== null) {
      if (t.current > 0) {
        const pct = ((t.target - t.current) / t.current) * 100;
        change = `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
      } else change = "لا يمكن الحساب (خط الأساس صفر)";
    }
    return {
      kpi: t.label,
      baseline: t.current === null ? "غير معروف" : formatNumber(t.current),
      target: t.target === null ? "غير محدد" : formatNumber(t.target),
      unit: t.unit || "—",
      deadline: t.deadline ?? (o.durationMonths ? `خلال ${o.durationMonths} شهر` : "غير محدد"),
      change,
      measurement: MEASUREMENT[t.metric],
      missing: miss,
    };
  });

  const g = inferGoalTypes(input);
  return {
    mainGoal: o.description,
    measurable: o.measurable ?? "غير محدد",
    baseline: o.baseline ?? "غير معروف",
    deadline: o.deadline ?? (o.durationMonths ? `خلال ${o.durationMonths} شهر` : "غير محدد"),
    smart,
    missing,
    rows,
    goalTypes: g.goals,
    goalTypesInferred: g.inferred,
  };
}
