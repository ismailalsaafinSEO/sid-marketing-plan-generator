import { defaultFormValues, emptyProduct, type PlanFormValues } from "../schema";

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? (T[K] extends unknown[] ? T[K] : DeepPartial<T[K]>) : T[K] };

export function makeForm(over: DeepPartial<PlanFormValues> = {}): PlanFormValues {
  const base = defaultFormValues("2026-01-01");
  base.business = { ...base.business, name: "متجر الورد", activity: "ecommerce", targetMarkets: ["السعودية"], stage: "new", model: "B2C" };
  base.objectives = { ...base.objectives, description: "زيادة المبيعات الشهرية عبر المتجر الإلكتروني بنسبة 30%" };
  base.audience = { ...base.audience, problem: "صعوبة إيجاد هدايا مميزة بسرعة" };
  base.current = { ...base.current, platforms: ["instagram", "tiktok"] };
  base.products.items = [
    { ...emptyProduct(), name: "باقة ورد", price: "200", cost: "80", priority: "high" },
    { ...emptyProduct(), name: "صندوق هدايا", price: "350", cost: "200", priority: "medium" },
    { ...emptyProduct(), name: "بطاقة تهنئة", price: "20", cost: "5", priority: "low" },
  ];
  for (const k of Object.keys(over) as (keyof PlanFormValues)[]) {
    // @ts-expect-error shallow-merge each section for test convenience
    base[k] = { ...base[k], ...over[k] };
  }
  return base;
}
