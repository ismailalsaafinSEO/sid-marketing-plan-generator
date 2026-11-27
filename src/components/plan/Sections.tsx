import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { Plus, Trash2, Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import * as O from "@/lib/plan/options";
import { emptyCompetitor, emptyProduct, emptyTarget, parseNum, type PlanFormValues } from "@/lib/plan/schema";
import { contributionMargin, conversionRate } from "@/lib/plan/engine/financialMetrics";
import { ChoiceField, SearchSelectField, SectionCard, SelectField, TagsField, TextField } from "./fields";

const grid = "grid gap-5 sm:grid-cols-2";

export function BusinessSection() {
  const activity = useWatch<PlanFormValues, "business.activity">({ name: "business.activity" });
  return (
    <SectionCard id="s1" num={1} title="معلومات المشروع" desc="البيانات الأساسية التي تحدد طبيعة النشاط والسوق.">
      <div className={grid}>
        <TextField name="business.name" label="اسم المشروع أو العلامة التجارية" required placeholder="مثال: متجر ريحان للهدايا" />
        <SearchSelectField name="business.activity" label="نوع النشاط" options={O.ACTIVITY_OPTIONS} required />
        {activity === "other" && <TextField name="business.activityOther" label="حدد النشاط" required />}
        <div className="sm:col-span-2"><TagsField name="business.targetMarkets" label="السوق المستهدف" required placeholder="مثال: السعودية، دبي" /></div>
        <TextField name="business.website" label="رابط الموقع الإلكتروني" placeholder="example.com" inputMode="url" hint="للمعلومية فقط — لا يتم فحص الموقع آليًا" />
        <SelectField name="business.stage" label="مرحلة المشروع الحالية" options={O.STAGE_OPTIONS} required hint="حسب تصنيفك أنت" />
        <ChoiceField name="business.model" label="نموذج العمل" options={O.MODEL_OPTIONS} required className="sm:col-span-2" />
      </div>
    </SectionCard>
  );
}

export function ObjectivesSection() {
  const { control } = useFormContext<PlanFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "objectives.targets" });
  const targets = useWatch<PlanFormValues, "objectives.targets">({ name: "objectives.targets" });
  return (
    <SectionCard id="s2" num={2} title="الأهداف التسويقية" desc="هدف SMART رئيسي ومستهدفات رقمية — اترك المجهول فارغًا ولن نختلق أرقامًا.">
      <div className={grid}>
        <TextField name="objectives.description" label="وصف الهدف الرئيسي" required multiline className="sm:col-span-2" placeholder="مثال: زيادة المبيعات الشهرية من المتجر الإلكتروني في الرياض" />
        <TextField name="objectives.measurable" label="المقياس المستهدف" placeholder="مثال: 150 طلبًا شهريًا" />
        <TextField name="objectives.baseline" label="خط الأساس الحالي" placeholder="مثال: 60 طلبًا شهريًا" />
        <TextField name="objectives.deadline" label="الموعد المستهدف" placeholder="مثال: نهاية يونيو 2026" />
        <SelectField name="objectives.durationMonths" label="مدة الهدف" options={O.MONTH_OPTIONS} />
      </div>
      <div className="mt-7">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold text-navy">المستهدفات الرقمية</h3>
          <Button type="button" variant="outline" size="sm" onClick={() => append(emptyTarget())} disabled={fields.length >= 10}><Plus /> إضافة مستهدف</Button>
        </div>
        {fields.length === 0 && <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">اختياري — أضف المؤشرات ذات الصلة فقط (متابعون، زيارات، عملاء محتملون، مبيعات…).</p>}
        <div className="space-y-3">
          {fields.map((f, i) => (
            <div key={f.id} className="grid gap-3 rounded-xl border border-border bg-muted/50 p-4 sm:grid-cols-6">
              <SelectField name={`objectives.targets.${i}.metric`} label="المؤشر" options={O.METRIC_OPTIONS} required className="sm:col-span-2" />
              {targets?.[i]?.metric === "custom" && <TextField name={`objectives.targets.${i}.customLabel`} label="اسم الهدف" required className="sm:col-span-2" />}
              <TextField name={`objectives.targets.${i}.current`} label="الحالي" inputMode="decimal" placeholder="لا أعرف" />
              <TextField name={`objectives.targets.${i}.target`} label="المستهدف" inputMode="decimal" />
              <TextField name={`objectives.targets.${i}.unit`} label="الوحدة" />
              <div className="flex items-end gap-2 sm:col-span-6">
                <TextField name={`objectives.targets.${i}.deadline`} label="الموعد" className="flex-1" placeholder="مثال: خلال 3 أشهر" />
                <Button type="button" variant="ghost" size="icon" aria-label="حذف المستهدف" onClick={() => remove(i)}><Trash2 className="text-destructive" /></Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SectionCard>
  );
}

export function AudienceSection() {
  const power = useWatch<PlanFormValues, "audience.purchasingPower">({ name: "audience.purchasingPower" });
  return (
    <SectionCard id="s3" num={3} title="الجمهور المستهدف" desc="من هم عملاؤك ولماذا يشترون؟">
      <div className={grid}>
        <div className="grid grid-cols-2 gap-3">
          <TextField name="audience.ageMin" label="العمر من" inputMode="numeric" placeholder="18" />
          <TextField name="audience.ageMax" label="إلى" inputMode="numeric" placeholder="45" />
        </div>
        <TextField name="audience.locations" label="الموقع الجغرافي" placeholder="مثال: الرياض وجدة" />
        <ChoiceField name="audience.gender" label="الجنس" options={O.GENDER_OPTIONS} required />
        <ChoiceField name="audience.purchasingPower" label="القوة الشرائية" options={O.POWER_OPTIONS} required />
        {power === "custom" && <TextField name="audience.purchasingPowerCustom" label="وصف القوة الشرائية" required className="sm:col-span-2" />}
        <TextField name="audience.interests" label="الاهتمامات" multiline placeholder="افصل بينها بفاصلة: الهدايا، المناسبات، الديكور" className="sm:col-span-2" />
        <TextField name="audience.problem" label="المشكلة الرئيسية التي يحلها منتجك" required multiline />
        <TextField name="audience.buyReason" label="السبب الرئيسي للشراء" multiline />
        <TextField name="audience.decisionProcess" label="كيف يتخذ العميل قرار الشراء؟" multiline className="sm:col-span-2" placeholder="مثال: يشاهد المحتوى على إنستقرام، يسأل عن السعر في الرسائل، ثم يطلب" />
      </div>
    </SectionCard>
  );
}

export function CompetitionSection() {
  const { control } = useFormContext<PlanFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "competition.competitors" });
  const comps = useWatch<PlanFormValues, "competition.competitors">({ name: "competition.competitors" });
  return (
    <SectionCard id="s4" num={4} title="المنافسون وتحليل SWOT" desc="من معرفتك بالسوق — لن ندّعي زيارة مواقع المنافسين.">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold text-navy">المنافسون</h3>
        <Button type="button" variant="outline" size="sm" onClick={() => append(emptyCompetitor())} disabled={fields.length >= 8}><Plus /> إضافة منافس</Button>
      </div>
      {fields.length === 0 && <p className="mb-4 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">لا يوجد منافسون مضافون — يمكنك المتابعة وسيُشار لذلك في الخطة.</p>}
      <div className="space-y-4">
        {fields.map((f, i) => (
          <div key={f.id} className="rounded-xl border border-border bg-muted/50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-navy">منافس {i + 1}</span>
              <Button type="button" variant="ghost" size="sm" onClick={() => remove(i)}><Trash2 className="text-destructive" /> حذف</Button>
            </div>
            <div className={grid}>
              <TextField name={`competition.competitors.${i}.name`} label="اسم المنافس" required />
              <TextField name={`competition.competitors.${i}.website`} label="موقع المنافس" inputMode="url" />
              <SelectField name={`competition.competitors.${i}.price`} label="سعره مقارنة بنا" options={O.PRICE_COMPARE_OPTIONS} required />
              <SelectField name={`competition.competitors.${i}.advantage`} label="ميزته التنافسية الرئيسية" options={O.ADVANTAGE_OPTIONS} required />
              {comps?.[i]?.advantage === "other" && <TextField name={`competition.competitors.${i}.advantageOther`} label="حدد الميزة" />}
              <TextField name={`competition.competitors.${i}.strengths`} label="نقاط القوة" multiline />
              <TextField name={`competition.competitors.${i}.weaknesses`} label="نقاط الضعف" multiline />
              <TextField name={`competition.competitors.${i}.topProducts`} label="المنتجات أو الخدمات الأكثر طلبًا لديه" className="sm:col-span-2" />
            </div>
          </div>
        ))}
      </div>
      <h3 className="mb-3 mt-7 font-semibold text-navy">تحليل مشروعك</h3>
      <div className={grid}>
        <TextField name="competition.strengths" label="نقاط قوة مشروعك" multiline placeholder="كل بند في سطر أو بفاصلة" />
        <TextField name="competition.weaknesses" label="نقاط ضعف مشروعك" multiline />
        <TextField name="competition.opportunities" label="فرص السوق المعروفة" multiline />
        <TextField name="competition.threats" label="التهديدات الخارجية" multiline />
      </div>
    </SectionCard>
  );
}

export function BudgetSection() {
  const cur = useWatch<PlanFormValues, "budget.currency">({ name: "budget.currency" });
  const [amount, period, months] = useWatch<PlanFormValues, ["budget.amount", "budget.period", "budget.months"]>({ name: ["budget.amount", "budget.period", "budget.months"] });
  const a = parseNum(amount);
  const m = Number(months) || 1;
  return (
    <SectionCard id="s5" num={5} title="الميزانية والموارد" desc="ميزانية صفرية مدعومة بخطة عضوية بالكامل.">
      <div className={grid}>
        <TextField name="budget.amount" label="الميزانية التسويقية" required inputMode="decimal" placeholder="مثال: 5000 أو 0" />
        <SelectField name="budget.currency" label="العملة" options={O.CURRENCY_OPTIONS} required />
        {cur === "other" && <TextField name="budget.currencyOther" label="رمز العملة" required placeholder="مثال: KWD" />}
        <ChoiceField name="budget.period" label="نوع الميزانية" options={O.PERIOD_OPTIONS} required />
        <SelectField name="budget.months" label="مدة الخطة" options={O.MONTH_OPTIONS} required />
        <TextField name="budget.startDate" label="تاريخ بدء الخطة" required type="date" />
        {a !== null && (
          <div className="flex items-end sm:col-span-2">
            <p className="w-full rounded-lg bg-primary-soft px-4 py-2.5 text-sm text-accent-foreground">
              {period === "monthly" ? `إجمالي الخطة = ${a.toLocaleString("en-US")} × ${m} = ${(a * m).toLocaleString("en-US", { maximumFractionDigits: 2 })}` : `المتوسط الشهري ≈ ${(a / m).toLocaleString("en-US", { maximumFractionDigits: 2 })} (الإجمالي ${a.toLocaleString("en-US")})`}
            </p>
          </div>
        )}
        <ChoiceField name="budget.executor" label="من سينفذ الخطة؟" options={O.EXECUTOR_OPTIONS} required className="sm:col-span-2" />
        <TextField name="budget.teamSize" label="عدد أعضاء الفريق المتاحين" inputMode="numeric" />
        <TextField name="budget.internalCapabilities" label="القدرات الداخلية" placeholder="مثال: كتابة محتوى، تصميم" />
        <TextField name="budget.productionCapabilities" label="قدرات إنتاج الإعلانات والفيديو" />
        <TextField name="budget.existingAssets" label="الأصول التسويقية الحالية" placeholder="مثال: صور منتجات، شعار، هوية" />
      </div>
    </SectionCard>
  );
}

export function ConversionHelper() {
  const [visitors, orders, leads, def, manual] = useWatch<PlanFormValues, ["current.visitors", "current.orders", "current.leads", "current.conversionDefinition", "current.conversionRate"]>({
    name: ["current.visitors", "current.orders", "current.leads", "current.conversionDefinition", "current.conversionRate"],
  });
  const conv = def === "purchases" ? parseNum(orders) : parseNum(leads);
  const v = parseNum(visitors);
  const calc = conversionRate(conv, v);
  const man = parseNum(manual);
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <div className="mb-2 flex items-center gap-2 text-navy"><Calculator className="h-4 w-4 text-primary" /><span className="font-display font-bold">حاسبة معدل التحويل</span></div>
      <p className="rounded-lg bg-primary-soft px-3 py-2 text-center text-sm font-medium text-accent-foreground">معدل التحويل = عدد التحويلات ÷ عدد الزيارات × 100</p>
      <dl className="mt-3 space-y-1.5 text-sm">
        <div className="flex justify-between"><dt className="text-muted-foreground">الزيارات</dt><dd>{v ?? "لا أعرف"}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">التحويلات ({def === "purchases" ? "طلبات" : "عملاء محتملون"})</dt><dd>{conv ?? "لا أعرف"}</dd></div>
        <div className="flex justify-between border-t border-border pt-1.5 font-semibold"><dt>المحسوب</dt><dd className="text-primary">{calc === null ? (v === 0 ? "لا يمكن القسمة على صفر" : "بيانات غير كافية") : `${calc.toFixed(2)}%`}</dd></div>
        {man !== null && <div className="flex justify-between"><dt className="text-muted-foreground">قيمتك المُدخلة</dt><dd>{man}% (تُعتمد كمصدر)</dd></div>}
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">يُحسب تلقائيًا من الحقول في قسم «الوضع التسويقي الحالي». المجهول لا يُعامل كصفر.</p>
    </div>
  );
}

export function CurrentSection() {
  const plats = useWatch<PlanFormValues, "current.platforms">({ name: "current.platforms" });
  const email = useWatch<PlanFormValues, "current.emailList">({ name: "current.emailList" });
  return (
    <SectionCard id="s6" num={6} title="الوضع التسويقي الحالي" desc="اترك الأرقام غير المعروفة فارغة (لا أعرف).">
      <div className={grid}>
        <ChoiceField name="current.seo" label="هل تستخدم SEO حاليًا؟" options={O.YES_NO_UNSURE} required />
        <SelectField name="current.cms" label="منصة الموقع" options={O.CMS_OPTIONS} required />
        <ChoiceField name="current.googleAds" label="هل تعلن على Google Ads؟" options={O.YES_NO} required />
        <ChoiceField name="current.metaAds" label="هل تعلن على Meta Ads؟" options={O.YES_NO} required />
        <ChoiceField name="current.analytics" label="أدوات التحليل المتوفرة" options={O.ANALYTICS_OPTIONS} multiple className="sm:col-span-2" />
        <TextField name="current.visitors" label="الزيارات الشهرية للموقع" inputMode="numeric" placeholder="لا أعرف" />
        <TextField name="current.orders" label="المبيعات/الطلبات الشهرية" inputMode="numeric" placeholder="لا أعرف" />
        <TextField name="current.leads" label="العملاء المحتملون شهريًا" inputMode="numeric" placeholder="لا أعرف" />
        <TextField name="current.revenue" label="الإيرادات الشهرية" inputMode="decimal" placeholder="لا أعرف" />
        <SelectField name="current.conversionDefinition" label="التحويل يعني" options={O.CONVERSION_DEF_OPTIONS} required />
        <TextField name="current.conversionRate" label="معدل التحويل الحالي (%)" inputMode="decimal" placeholder="يُحسب تلقائيًا إن تُرك فارغًا" />
        <div className="sm:col-span-2 lg:hidden"><ConversionHelper /></div>
        <TextField name="current.aov" label="متوسط قيمة الطلب" inputMode="decimal" placeholder="لا أعرف" />
        <ChoiceField name="current.emailList" label="هل لديك قائمة بريدية؟" options={O.YES_NO} required />
        {email === "yes" && <TextField name="current.emailListSize" label="عدد المشتركين" inputMode="numeric" />}
        <ChoiceField name="current.customerDb" label="هل لديك قاعدة بيانات عملاء؟" options={O.YES_NO} required />
        <TextField name="current.bestChannels" label="القنوات التي حققت أفضل مبيعات" className="sm:col-span-2" placeholder="مثال: إنستقرام والواتساب" />
        <ChoiceField name="current.platforms" label="منصات التواصل المستخدمة أو المخطط لها" options={O.PLATFORM_OPTIONS} multiple required className="sm:col-span-2" />
        {plats?.includes("other") && <TextField name="current.otherPlatform" label="اسم المنصة الأخرى" />}
      </div>
    </SectionCard>
  );
}

export function ProductsSection() {
  const { control, register } = useFormContext<PlanFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "products.items" });
  const items = useWatch<PlanFormValues, "products.items">({ name: "products.items" });
  const fewer = useWatch<PlanFormValues, "products.fewerThanThree">({ name: "products.fewerThanThree" });
  const { formState } = useFormContext<PlanFormValues>();
  const rootErr = (formState.errors.products?.items as { message?: string } | undefined)?.message ?? formState.errors.products?.items?.root?.message;
  const min = fewer ? 1 : 3;
  return (
    <SectionCard id="s7" num={7} title="المنتجات والخدمات" desc="من 3 إلى 10 عروض — نحسب المساهمة والهامش تلقائيًا.">
      <label className="mb-4 flex items-center gap-3 text-sm">
        <Controller_Switch control={control} />
        لدي أقل من 3 منتجات أو خدمات
      </label>
      <div className="space-y-4">
        {fields.map((f, i) => {
          const it = items?.[i];
          const cm = contributionMargin(parseNum(it?.price), parseNum(it?.cost));
          const manual = parseNum(it?.margin);
          return (
            <div key={f.id} className="rounded-xl border border-border bg-muted/50 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-navy">عرض {i + 1}</span>
                <Button type="button" variant="ghost" size="sm" onClick={() => remove(i)} disabled={fields.length <= min}><Trash2 className="text-destructive" /> حذف</Button>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <TextField name={`products.items.${i}.name`} label="اسم المنتج أو الخدمة" required className="sm:col-span-3" />
                <TextField name={`products.items.${i}.price`} label="سعر البيع" inputMode="decimal" />
                <TextField name={`products.items.${i}.cost`} label="تكلفة البيع/التنفيذ" inputMode="decimal" />
                <TextField name={`products.items.${i}.margin`} label="هامش الربح (%)" inputMode="decimal" />
                <TextField name={`products.items.${i}.seasonality`} label="الموسمية" placeholder="مثال: رمضان، طوال السنة" />
                <SelectField name={`products.items.${i}.priority`} label="أولوية الترويج" options={O.PRIORITY_OPTIONS} required />
                <div className="flex items-end">
                  <p className={`w-full rounded-lg px-3 py-2 text-xs ${cm && manual !== null && Math.abs(manual - cm.marginPct) > 2 ? "bg-warning-soft text-warning" : "bg-surface text-muted-foreground"}`}>
                    {cm ? `المساهمة ${cm.contribution.toLocaleString("en-US")} · الهامش ${cm.marginPct.toFixed(1)}%${manual !== null && Math.abs(manual - cm.marginPct) > 2 ? " — يختلف عن المُدخل" : ""}` : "أدخل السعر والتكلفة لحساب الهامش"}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {rootErr && <p className="mt-3 text-sm text-destructive">{rootErr}</p>}
      <Button type="button" variant="outline" className="mt-4" onClick={() => append(emptyProduct())} disabled={fields.length >= 10}><Plus /> إضافة منتج أو خدمة</Button>
    </SectionCard>
  );
}

import { Controller, type Control } from "react-hook-form";
function Controller_Switch({ control }: { control: Control<PlanFormValues> }) {
  return <Controller control={control} name="products.fewerThanThree" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} dir="ltr" />} />;
}
