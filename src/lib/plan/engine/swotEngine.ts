import type { PlanInput, ProductAnalysis, SwotResult, Tagged } from "./types";

const u = (text: string): Tagged => ({ text, source: "user" });
const inf = (text: string): Tagged => ({ text, source: "inference" });

export function buildSwot(input: PlanInput, products: ProductAnalysis[]): SwotResult {
  const c = input.competition;
  const strengths: Tagged[] = c.strengths.map(u);
  const weaknesses: Tagged[] = c.weaknesses.map(u);
  const opportunities: Tagged[] = c.opportunities.map(u);
  const threats: Tagged[] = c.threats.map(u);

  // Inferences from the rest of the inputs (clearly tagged).
  const healthy = products.filter((p) => p.effectiveMargin !== null && p.effectiveMargin >= 40);
  if (healthy.length) strengths.push(inf(`هوامش مساهمة جيدة في: ${healthy.map((p) => p.name).slice(0, 3).join("، ")}`));
  if (input.current.emailList || input.current.customerDb)
    strengths.push(inf("امتلاك بيانات عملاء/قائمة بريدية قابلة للتفعيل"));
  if (input.current.analytics.length >= 2) strengths.push(inf("بنية قياس قائمة تسمح بتحسين القرارات"));
  if (input.budget.executor === "agency") strengths.push(inf("دعم تنفيذي متخصص عبر وكالة"));

  if (!input.business.hasWebsite) weaknesses.push(inf("لا يوجد موقع إلكتروني"));
  if (input.current.analytics.length === 0) weaknesses.push(inf("لا توجد أدوات قياس مفعّلة"));
  if (input.budget.executor === "owner" && (input.budget.teamSize ?? 1) <= 1)
    weaknesses.push(inf("محدودية الموارد التنفيذية (شخص واحد)"));
  if (toZero(input)) weaknesses.push(inf("لا توجد ميزانية للإعلانات المدفوعة"));

  c.competitors.forEach((comp) => {
    comp.weaknesses.slice(0, 2).forEach((w) => opportunities.push(inf(`استغلال ضعف ${comp.name}: ${w}`)));
    if (comp.price === "expensive") opportunities.push(inf(`تقديم قيمة أفضل مقابل السعر مقارنة بـ${comp.name}`));
  });
  if (input.current.platforms.length > 0 && input.business.stage !== "old")
    opportunities.push(inf("بناء حضور مبكر ومتسق على المنصات المختارة"));

  c.competitors.forEach((comp) => {
    if (comp.price === "cheaper") threats.push(inf(`ضغط سعري من ${comp.name} (أرخص)`));
    comp.strengths.slice(0, 1).forEach((s) => threats.push(inf(`قوة المنافس ${comp.name}: ${s}`)));
  });
  if (products.some((p) => p.seasonality)) threats.push(inf("تذبذب الطلب الموسمي لبعض العروض"));

  const implications = [
    {
      title: "استثمار نقاط القوة",
      text: strengths[0]
        ? `اجعل «${strengths[0].text}» محور الرسائل الإعلانية والمحتوى التعريفي.`
        : "حدّد نقطة قوة واحدة واضحة واجعلها محور الرسائل التسويقية.",
    },
    {
      title: "معالجة نقاط الضعف",
      text: weaknesses[0]
        ? `ابدأ بمعالجة «${weaknesses[0].text}» ضمن أنشطة الشهر الأول قبل التوسع.`
        : "راجع تجربة العميل من أول تواصل حتى الشراء لاكتشاف نقاط الضعف.",
    },
    {
      title: "اقتناص الفرص",
      text: opportunities[0]
        ? `خصص محتوى وحملات تستهدف: ${opportunities[0].text}.`
        : "راقب تعليقات عملاء المنافسين لاكتشاف احتياجات غير ملباة.",
    },
    {
      title: "تقليل التعرض للتهديدات",
      text: threats[0]
        ? `جهّز ردًا واضحًا على «${threats[0].text}» من خلال إبراز القيمة والضمانات.`
        : "تابع تحركات المنافسين شهريًا وحدّث الرسائل عند الحاجة.",
    },
  ];

  return { strengths, weaknesses, opportunities, threats, implications };
}

function toZero(input: PlanInput) {
  return Math.round(input.budget.amount * 100) <= 0;
}
