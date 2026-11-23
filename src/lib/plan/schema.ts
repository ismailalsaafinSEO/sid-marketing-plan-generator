import { z } from "zod";

import {
  ACTIVITY_OPTIONS,
  ADVANTAGE_OPTIONS,
  ANALYTICS_OPTIONS,
  CMS_OPTIONS,
  CONVERSION_DEF_OPTIONS,
  CURRENCY_OPTIONS,
  EXECUTOR_OPTIONS,
  GENDER_OPTIONS,
  METRIC_OPTIONS,
  MODEL_OPTIONS,
  PERIOD_OPTIONS,
  PLATFORM_OPTIONS,
  POWER_OPTIONS,
  PRICE_COMPARE_OPTIONS,
  PRIORITY_OPTIONS,
  STAGE_OPTIONS,
  YES_NO,
  YES_NO_UNSURE,
  values,
} from "./options";

/** Converts Arabic-Indic / Persian digits and Arabic decimal separators to ASCII. */
export function normalizeDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\u066B/g, ".")
    .replace(/[\u066C,\s]/g, "");
}

/** Parses an optional numeric string. Empty means "unknown" (null), never zero. */
export function parseNum(input: string | undefined | null): number | null {
  if (input == null) return null;
  const s = normalizeDigits(String(input)).trim();
  if (s === "") return null;
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const isNumOrEmpty = (v: string) => {
  const s = normalizeDigits(v).trim();
  return s === "" || /^\d+(\.\d+)?$/.test(s);
};

const optionalNumber = z
  .string()
  .max(20, "القيمة طويلة جدًا")
  .refine(isNumOrEmpty, "أدخل رقمًا موجبًا صحيحًا (مثال: 1500)");

const optionalPercent = optionalNumber.refine((v) => {
  const n = parseNum(v);
  return n === null || n <= 100;
}, "النسبة يجب أن تكون بين 0 و 100");

const optionalUrl = z
  .string()
  .trim()
  .max(300, "الرابط طويل جدًا")
  .refine((v) => {
    if (v === "") return true;
    try {
      const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
      return /\.[a-z\u0600-\u06FF]{2,}$/i.test(u.hostname);
    } catch {
      return false;
    }
  }, "أدخل رابطًا صحيحًا مثل example.com");

const text = (max: number) => z.string().max(max, `الحد الأقصى ${max} حرفًا`);
const required = (max: number, msg = "هذا الحقل مطلوب") =>
  z.string().trim().min(1, msg).max(max, `الحد الأقصى ${max} حرفًا`);

export const targetSchema = z
  .object({
    metric: z.enum(values(METRIC_OPTIONS)),
    customLabel: text(80),
    current: optionalNumber,
    target: optionalNumber,
    unit: text(30),
    deadline: text(40),
  })
  .superRefine((t, ctx) => {
    if (t.metric === "custom" && t.customLabel.trim() === "") {
      ctx.addIssue({ code: "custom", path: ["customLabel"], message: "اكتب اسم الهدف المخصص" });
    }
  });

export const competitorSchema = z.object({
  name: required(100, "اكتب اسم المنافس أو احذف هذا الإدخال"),
  website: optionalUrl,
  price: z.enum(values(PRICE_COMPARE_OPTIONS)),
  strengths: text(400),
  weaknesses: text(400),
  topProducts: text(300),
  advantage: z.enum(values(ADVANTAGE_OPTIONS)),
  advantageOther: text(100),
});

export const productSchema = z.object({
  name: required(100, "اكتب اسم المنتج أو الخدمة"),
  price: optionalNumber,
  cost: optionalNumber,
  margin: optionalPercent,
  seasonality: text(120),
  priority: z.enum(values(PRIORITY_OPTIONS)),
});

export const planFormSchema = z
  .object({
    business: z.object({
      name: required(120, "اسم المشروع مطلوب"),
      activity: z.enum(values(ACTIVITY_OPTIONS), { message: "اختر نوع النشاط" }),
      activityOther: text(80),
      targetMarkets: z
        .array(z.string().trim().min(1).max(60))
        .min(1, "أضف دولة أو مدينة واحدة على الأقل")
        .max(15, "الحد الأقصى 15 سوقًا"),
      website: optionalUrl,
      stage: z.enum(values(STAGE_OPTIONS), { message: "اختر مرحلة المشروع" }),
      model: z.enum(values(MODEL_OPTIONS), { message: "اختر نموذج العمل" }),
    }),
    objectives: z.object({
      description: required(500, "صف هدفك التسويقي الرئيسي"),
      measurable: text(200),
      baseline: text(120),
      deadline: text(60),
      durationMonths: z.string(),
      targets: z.array(targetSchema).max(10, "الحد الأقصى 10 مستهدفات"),
    }),
    audience: z.object({
      ageMin: optionalNumber,
      ageMax: optionalNumber,
      locations: text(300),
      gender: z.enum(values(GENDER_OPTIONS)),
      interests: text(400),
      purchasingPower: z.enum(values(POWER_OPTIONS)),
      purchasingPowerCustom: text(200),
      problem: required(500, "اكتب المشكلة التي يحلها منتجك أو خدمتك"),
      buyReason: text(500),
      decisionProcess: text(500),
    }),
    competition: z.object({
      competitors: z.array(competitorSchema).max(8, "الحد الأقصى 8 منافسين"),
      strengths: text(600),
      weaknesses: text(600),
      opportunities: text(600),
      threats: text(600),
    }),
    budget: z.object({
      amount: z
        .string()
        .refine((v) => normalizeDigits(v).trim() !== "", "أدخل الميزانية (يمكن إدخال 0)")
        .refine(isNumOrEmpty, "أدخل رقمًا موجبًا صحيحًا")
        .refine((v) => (parseNum(v) ?? 0) <= 1_000_000_000, "القيمة كبيرة جدًا"),
      currency: z.enum(values(CURRENCY_OPTIONS)),
      currencyOther: text(12),
      period: z.enum(values(PERIOD_OPTIONS)),
      months: z.string().refine((v) => {
        const n = Number(v);
        return Number.isInteger(n) && n >= 1 && n <= 12;
      }, "اختر مدة بين 1 و 12 شهرًا"),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "اختر تاريخ بدء الخطة"),
      executor: z.enum(values(EXECUTOR_OPTIONS)),
      teamSize: optionalNumber,
      internalCapabilities: text(400),
      productionCapabilities: text(400),
      existingAssets: text(400),
    }),
    current: z.object({
      seo: z.enum(values(YES_NO_UNSURE)),
      googleAds: z.enum(values(YES_NO)),
      metaAds: z.enum(values(YES_NO)),
      cms: z.enum(values(CMS_OPTIONS)),
      analytics: z.array(z.enum(values(ANALYTICS_OPTIONS))),
      visitors: optionalNumber,
      orders: optionalNumber,
      leads: optionalNumber,
      revenue: optionalNumber,
      conversionDefinition: z.enum(values(CONVERSION_DEF_OPTIONS)),
      conversionRate: optionalPercent,
      aov: optionalNumber,
      emailList: z.enum(values(YES_NO)),
      emailListSize: optionalNumber,
      customerDb: z.enum(values(YES_NO)),
      bestChannels: text(300),
      platforms: z
        .array(z.enum(values(PLATFORM_OPTIONS)))
        .min(1, "اختر منصة واحدة على الأقل لبناء خطة المحتوى"),
      otherPlatform: text(40),
    }),
    products: z.object({
      fewerThanThree: z.boolean(),
      items: z.array(productSchema).max(10, "الحد الأقصى 10 منتجات أو خدمات"),
    }),
  })
  .superRefine((v, ctx) => {
    const min = v.products.fewerThanThree ? 1 : 3;
    if (v.products.items.length < min) {
      ctx.addIssue({
        code: "custom",
        path: ["products", "items"],
        message: v.products.fewerThanThree
          ? "أضف منتجًا أو خدمة واحدة على الأقل"
          : "أضف 3 منتجات أو خدمات على الأقل، أو فعّل خيار «لدي أقل من 3»",
      });
    }
    const a = parseNum(v.audience.ageMin);
    const b = parseNum(v.audience.ageMax);
    if (a !== null && (a < 10 || a > 100))
      ctx.addIssue({ code: "custom", path: ["audience", "ageMin"], message: "عمر غير منطقي" });
    if (b !== null && (b < 10 || b > 100))
      ctx.addIssue({ code: "custom", path: ["audience", "ageMax"], message: "عمر غير منطقي" });
    if (a !== null && b !== null && a > b)
      ctx.addIssue({
        code: "custom",
        path: ["audience", "ageMax"],
        message: "الحد الأعلى يجب أن يكون أكبر من الحد الأدنى",
      });
    if (v.budget.currency === "other" && v.budget.currencyOther.trim() === "")
      ctx.addIssue({ code: "custom", path: ["budget", "currencyOther"], message: "اكتب رمز العملة" });
    if (v.business.activity === "other" && v.business.activityOther.trim() === "")
      ctx.addIssue({ code: "custom", path: ["business", "activityOther"], message: "اكتب نوع النشاط" });
    if (v.audience.purchasingPower === "custom" && v.audience.purchasingPowerCustom.trim() === "")
      ctx.addIssue({
        code: "custom",
        path: ["audience", "purchasingPowerCustom"],
        message: "صف القوة الشرائية",
      });
    v.products.items.forEach((p, i) => {
      const price = parseNum(p.price);
      const cost = parseNum(p.cost);
      if (price !== null && price === 0 && cost !== null && cost > 0)
        ctx.addIssue({
          code: "custom",
          path: ["products", "items", i, "price"],
          message: "سعر البيع صفر مع وجود تكلفة",
        });
    });
  });

export type PlanFormValues = z.infer<typeof planFormSchema>;
export type TargetFormValue = z.infer<typeof targetSchema>;
export type CompetitorFormValue = z.infer<typeof competitorSchema>;
export type ProductFormValue = z.infer<typeof productSchema>;

export const emptyTarget = (): TargetFormValue => ({
  metric: "sales",
  customLabel: "",
  current: "",
  target: "",
  unit: "",
  deadline: "",
});

export const emptyCompetitor = (): CompetitorFormValue => ({
  name: "",
  website: "",
  price: "unknown",
  strengths: "",
  weaknesses: "",
  topProducts: "",
  advantage: "quality",
  advantageOther: "",
});

export const emptyProduct = (): ProductFormValue => ({
  name: "",
  price: "",
  cost: "",
  margin: "",
  seasonality: "",
  priority: "medium",
});

export function defaultFormValues(startDate = ""): PlanFormValues {
  return {
    business: {
      name: "",
      // The enum fields start empty so the user must choose; zod rejects "" on submit.
      activity: "" as PlanFormValues["business"]["activity"],
      activityOther: "",
      targetMarkets: [],
      website: "",
      stage: "" as PlanFormValues["business"]["stage"],
      model: "" as PlanFormValues["business"]["model"],
    },
    objectives: {
      description: "",
      measurable: "",
      baseline: "",
      deadline: "",
      durationMonths: "3",
      targets: [],
    },
    audience: {
      ageMin: "",
      ageMax: "",
      locations: "",
      gender: "all",
      interests: "",
      purchasingPower: "medium",
      purchasingPowerCustom: "",
      problem: "",
      buyReason: "",
      decisionProcess: "",
    },
    competition: {
      competitors: [],
      strengths: "",
      weaknesses: "",
      opportunities: "",
      threats: "",
    },
    budget: {
      amount: "",
      currency: "SAR",
      currencyOther: "",
      period: "monthly",
      months: "3",
      startDate,
      executor: "owner",
      teamSize: "",
      internalCapabilities: "",
      productionCapabilities: "",
      existingAssets: "",
    },
    current: {
      seo: "no",
      googleAds: "no",
      metaAds: "no",
      cms: "none",
      analytics: [],
      visitors: "",
      orders: "",
      leads: "",
      revenue: "",
      conversionDefinition: "purchases",
      conversionRate: "",
      aov: "",
      emailList: "no",
      emailListSize: "",
      customerDb: "no",
      bestChannels: "",
      platforms: [],
      otherPlatform: "",
    },
    products: {
      fewerThanThree: false,
      items: [emptyProduct(), emptyProduct(), emptyProduct()],
    },
  };
}
