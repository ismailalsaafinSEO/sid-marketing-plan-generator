// Option lists and Arabic labels shared by the form, the engine and the report.

export const ACTIVITY_OPTIONS = [
  { value: "ecommerce", label: "تجارة إلكترونية" },
  { value: "services", label: "خدمات" },
  { value: "local", label: "نشاط محلي (متجر، مطعم، صالون…)" },
  { value: "manufacturing", label: "تصنيع" },
  { value: "education", label: "تعليم وتدريب" },
  { value: "healthcare", label: "رعاية صحية" },
  { value: "technology", label: "تقنية" },
  { value: "saas", label: "برمجيات كخدمة (SaaS)" },
  { value: "realestate", label: "عقارات" },
  { value: "hospitality", label: "ضيافة وسياحة" },
  { value: "other", label: "أخرى" },
] as const;
export type Activity = (typeof ACTIVITY_OPTIONS)[number]["value"];

export const STAGE_OPTIONS = [
  { value: "building", label: "قيد الإنشاء" },
  { value: "new", label: "جديد" },
  { value: "mid", label: "متوسط" },
  { value: "old", label: "قديم" },
] as const;
export type Stage = (typeof STAGE_OPTIONS)[number]["value"];

export const MODEL_OPTIONS = [
  { value: "B2B", label: "B2B — البيع للشركات" },
  { value: "B2C", label: "B2C — البيع للأفراد" },
] as const;
export type BusinessModel = (typeof MODEL_OPTIONS)[number]["value"];

export const METRIC_OPTIONS = [
  { value: "followers", label: "نمو المتابعين", unit: "متابع" },
  { value: "engagement", label: "التفاعل على المنصات", unit: "%" },
  { value: "reach", label: "الوصول ومرات الظهور", unit: "ظهور" },
  { value: "traffic", label: "زيارات الموقع", unit: "زيارة" },
  { value: "leads", label: "العملاء المحتملون", unit: "عميل محتمل" },
  { value: "sales", label: "المبيعات / الطلبات", unit: "طلب" },
  { value: "revenue", label: "الإيرادات", unit: "عملة" },
  { value: "conversion", label: "معدل التحويل", unit: "%" },
  { value: "ads", label: "أداء الإعلانات (ROAS / CPA)", unit: "" },
  { value: "custom", label: "هدف مخصص", unit: "" },
] as const;
export type MetricType = (typeof METRIC_OPTIONS)[number]["value"];

export const GENDER_OPTIONS = [
  { value: "male", label: "ذكور" },
  { value: "female", label: "إناث" },
  { value: "all", label: "الجميع" },
] as const;
export type Gender = (typeof GENDER_OPTIONS)[number]["value"];

export const POWER_OPTIONS = [
  { value: "low", label: "منخفضة" },
  { value: "medium", label: "متوسطة" },
  { value: "high", label: "مرتفعة" },
  { value: "custom", label: "وصف مخصص" },
] as const;
export type PurchasingPower = (typeof POWER_OPTIONS)[number]["value"];

export const PRICE_COMPARE_OPTIONS = [
  { value: "cheaper", label: "أرخص منّا" },
  { value: "similar", label: "مشابه لنا" },
  { value: "expensive", label: "أغلى منّا" },
  { value: "unknown", label: "غير معروف" },
] as const;
export type PriceCompare = (typeof PRICE_COMPARE_OPTIONS)[number]["value"];

export const ADVANTAGE_OPTIONS = [
  { value: "price", label: "السعر" },
  { value: "quality", label: "الجودة" },
  { value: "speed", label: "السرعة" },
  { value: "other", label: "أخرى" },
] as const;
export type Advantage = (typeof ADVANTAGE_OPTIONS)[number]["value"];

export const CURRENCY_OPTIONS = [
  { value: "SAR", label: "ريال سعودي (SAR)" },
  { value: "USD", label: "دولار أمريكي (USD)" },
  { value: "EUR", label: "يورو (EUR)" },
  { value: "AED", label: "درهم إماراتي (AED)" },
  { value: "other", label: "عملة أخرى" },
] as const;
export type Currency = (typeof CURRENCY_OPTIONS)[number]["value"];

export const PERIOD_OPTIONS = [
  { value: "monthly", label: "شهرية" },
  { value: "total", label: "إجمالية لكامل الخطة" },
] as const;
export type BudgetPeriod = (typeof PERIOD_OPTIONS)[number]["value"];

export const EXECUTOR_OPTIONS = [
  { value: "owner", label: "صاحب المشروع" },
  { value: "team", label: "فريق تسويق" },
  { value: "agency", label: "وكالة تسويق" },
] as const;
export type Executor = (typeof EXECUTOR_OPTIONS)[number]["value"];

export const YES_NO_UNSURE = [
  { value: "yes", label: "نعم" },
  { value: "no", label: "لا" },
  { value: "unsure", label: "غير متأكد" },
] as const;
export const YES_NO = [
  { value: "yes", label: "نعم" },
  { value: "no", label: "لا" },
] as const;

export const CMS_OPTIONS = [
  { value: "wordpress", label: "WordPress" },
  { value: "shopify", label: "Shopify" },
  { value: "salla", label: "سلة (Salla)" },
  { value: "woocommerce", label: "WooCommerce" },
  { value: "wix", label: "Wix" },
  { value: "custom", label: "موقع مخصص" },
  { value: "other", label: "أخرى" },
  { value: "none", label: "لا يوجد موقع" },
] as const;
export type Cms = (typeof CMS_OPTIONS)[number]["value"];

export const ANALYTICS_OPTIONS = [
  { value: "ga", label: "Google Analytics" },
  { value: "gsc", label: "Google Search Console" },
  { value: "pixel", label: "Meta Pixel" },
  { value: "gads", label: "Google Ads Conversion Tracking" },
  { value: "other", label: "أخرى" },
  { value: "none", label: "لا يوجد" },
] as const;
export type AnalyticsTool = (typeof ANALYTICS_OPTIONS)[number]["value"];

export const PLATFORM_OPTIONS = [
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "tiktok", label: "TikTok" },
  { value: "x", label: "X" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "youtube", label: "YouTube" },
  { value: "snapchat", label: "Snapchat" },
  { value: "pinterest", label: "Pinterest" },
  { value: "other", label: "أخرى" },
] as const;
export type Platform = (typeof PLATFORM_OPTIONS)[number]["value"];

export const CONVERSION_DEF_OPTIONS = [
  { value: "purchases", label: "عمليات الشراء / الطلبات" },
  { value: "leads", label: "العملاء المحتملون" },
] as const;
export type ConversionDefinition = (typeof CONVERSION_DEF_OPTIONS)[number]["value"];

export const PRIORITY_OPTIONS = [
  { value: "high", label: "عالية" },
  { value: "medium", label: "متوسطة" },
  { value: "low", label: "منخفضة" },
] as const;
export type Priority = (typeof PRIORITY_OPTIONS)[number]["value"];

export const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: i === 0 ? "شهر واحد" : i === 1 ? "شهران" : i + 1 <= 10 ? `${i + 1} أشهر` : `${i + 1} شهرًا`,
}));

export function labelOf<T extends { value: string; label: string }>(
  options: readonly T[],
  value: string,
): string {
  return options.find((o) => o.value === value)?.label ?? value;
}

export function values<T extends { value: string }>(options: readonly T[]) {
  return options.map((o) => o.value) as [T["value"], ...T["value"][]];
}
