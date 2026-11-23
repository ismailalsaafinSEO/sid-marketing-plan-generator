import { MEDIA_CATEGORY_FOR_CHANNEL } from "./budgetAllocation";
import { channelIsSocial } from "./channelSelection";
import { roleResolver } from "./executionPlanner";
import { largestRemainder } from "./money";
import type { BudgetResult, Campaign, ChannelRecommendation, GoalType, PlanInput, ProductAnalysis } from "./types";

const NON_SEASONAL = /^(لا|لا يوجد|طوال السنة|طوال العام|على مدار السنة|غير موسمي|none|no)$/i;

export function planCampaigns(
  input: PlanInput,
  channels: ChannelRecommendation[],
  goals: GoalType[],
  products: ProductAnalysis[],
  budget: BudgetResult,
  audienceLabel: string,
): Campaign[] {
  const m = input.budget.months;
  const r = roleResolver(input);
  const ranked = [...products].filter((p) => !(p.contribution !== null && p.contribution <= 0)).sort((a, b) => a.rank - b.rank);
  const P1 = ranked[0]?.name ?? products[0]?.name ?? input.business.name;
  const P2 = ranked[1]?.name ?? null;
  const byId = new Map(channels.map((c) => [c.id, c]));
  const social = channels.filter((c) => channelIsSocial(c.id));
  const topSocial = social[0];
  const b2b = input.business.model === "B2B";
  const wantsLeads = goals.includes("leads") || b2b;
  const advantage = input.competition.strengths[0] ?? input.audience.buyReason ?? "قيمة واضحة";
  const list: Campaign[] = [];
  let n = 0;
  const id = () => `c${++n}`;
  const base = { budgetMinor: 0, periodNote: null as string | null };

  if (input.business.stage === "building" || input.business.stage === "new") {
    const ch = byId.get("meta_ads") ?? topSocial ?? channels[0];
    if (ch) {
      list.push({
        ...base,
        id: id(),
        name: `حملة إطلاق وتعريف بـ${input.business.name}`,
        product: "العلامة التجارية",
        objective: "بناء الوعي والتعريف بالعلامة",
        channel: ch.label,
        channelId: ch.id,
        audience: audienceLabel,
        message: `${input.business.name} يقدّم حلًا لـ«${input.audience.problem}»`,
        cta: "تابعنا / تعرّف علينا",
        isPaid: false, // launch runs organically; paid always-on campaigns carry the media budget
        startMonth: 1,
        endMonth: Math.min(2, m),
        kpi: "الوصول والمتابعون الجدد",
        responsible: r.responsible("content"),
      });
    }
  }

  const google = byId.get("google_ads");
  if (google) {
    list.push({
      ...base,
      id: id(),
      name: wantsLeads ? `حملة بحث لتوليد طلبات «${P1}»` : `حملة بحث لمبيعات «${P1}»`,
      product: P1,
      objective: wantsLeads ? "عملاء محتملون بنية عالية" : "مبيعات مباشرة",
      channel: google.label,
      channelId: "google_ads",
      audience: "الباحثون عن الحل على Google",
      message: `«${P1}» — ${advantage}`,
      cta: wantsLeads ? "اطلب عرض سعر" : "اطلب الآن",
      isPaid: true,
      startMonth: 1,
      endMonth: m,
      kpi: "تكلفة التحويل (CPA) وعدد التحويلات",
      responsible: r.responsible("ads"),
    });
  }
  const meta = byId.get("meta_ads");
  if (meta) {
    list.push({
      ...base,
      id: id(),
      name: wantsLeads ? `حملة Meta لجمع عملاء محتملين — «${P1}»` : `حملة Meta لتحويلات «${P1}»`,
      product: P1,
      objective: wantsLeads ? "عملاء محتملون" : "تحويلات ومبيعات",
      channel: meta.label,
      channelId: "meta_ads",
      audience: audienceLabel,
      message: `حل عملي لـ«${input.audience.problem}»`,
      cta: wantsLeads ? "سجّل اهتمامك" : "تسوّق الآن",
      isPaid: true,
      startMonth: 1,
      endMonth: m,
      kpi: "تكلفة النتيجة وROAS",
      responsible: r.responsible("ads"),
    });
  }
  const rt = byId.get("retargeting");
  if (rt) {
    list.push({
      ...base,
      id: id(),
      name: `إعادة استهداف المهتمين بـ«${P1}»${P2 ? ` و«${P2}»` : ""}`,
      product: P2 ? `${P1}، ${P2}` : P1,
      objective: "استعادة المهتمين وإتمام الشراء",
      channel: rt.label,
      channelId: "retargeting",
      audience: "زوار الموقع والمتفاعلون خلال آخر 30 يومًا",
      message: "معالجة الاعتراضات وعرض الضمانات",
      cta: "أكمل طلبك",
      isPaid: true,
      startMonth: 1,
      endMonth: m,
      kpi: "معدل التحويل من إعادة الاستهداف",
      responsible: r.responsible("ads"),
    });
  }
  if (wantsLeads && !google && !meta) {
    const ch = byId.get("linkedin") ?? byId.get("email") ?? topSocial ?? channels[0];
    if (ch) {
      list.push({
        ...base,
        id: id(),
        name: `حملة توليد عملاء محتملين عبر دليل مجاني حول «${input.audience.problem}»`,
        product: P1,
        objective: "عملاء محتملون مؤهلون",
        channel: ch.label,
        channelId: ch.id,
        audience: audienceLabel,
        message: "محتوى مفيد مقابل بيانات التواصل",
        cta: "حمّل الدليل / احجز استشارة",
        isPaid: false,
        startMonth: Math.min(2, m),
        endMonth: m,
        kpi: "عدد العملاء المحتملين المؤهلين",
        responsible: r.responsible("content"),
      });
    }
  }
  if (!google && !meta && topSocial) {
    list.push({
      ...base,
      id: id(),
      name: `حملة محتوى عضوية لـ«${P1}»`,
      product: P1,
      objective: goals.includes("sales") ? "مبيعات عضوية" : "التفاعل والوعي",
      channel: topSocial.label,
      channelId: topSocial.id,
      audience: audienceLabel,
      message: `كيف يحل «${P1}» مشكلة «${input.audience.problem}»`,
      cta: "راسلنا للطلب",
      isPaid: false,
      startMonth: 1,
      endMonth: m,
      kpi: "الرسائل والطلبات من المنصة",
      responsible: r.responsible("content"),
    });
  }
  const local = byId.get("local_seo");
  if (local) {
    list.push({
      ...base,
      id: id(),
      name: "حملة التقييمات الحقيقية والظهور المحلي",
      product: "العلامة التجارية",
      objective: "زيادة الظهور المحلي والثقة",
      channel: local.label,
      channelId: "local_seo",
      audience: "العملاء الحاليون والباحثون محليًا",
      message: "رأيك يساعد غيرك على اختيار الأفضل",
      cta: "قيّمنا على Google",
      isPaid: false,
      startMonth: 1,
      endMonth: m,
      kpi: "عدد التقييمات الجديدة ومتوسطها",
      responsible: r.responsible("content"),
    });
  }
  const email = byId.get("email");
  if (email && m >= 2) {
    list.push({
      ...base,
      id: id(),
      name: "سلسلة بريدية للترحيب والرعاية",
      product: P2 ?? P1,
      objective: "رعاية العملاء المحتملين وتكرار الشراء",
      channel: email.label,
      channelId: "email",
      audience: "المشتركون والعملاء الحاليون",
      message: "قيمة مستمرة وتذكير بالعروض المناسبة",
      cta: "اكتشف المزيد",
      isPaid: false,
      startMonth: 2,
      endMonth: m,
      kpi: "معدل النقر والتحويل من البريد",
      responsible: r.responsible("content"),
    });
  }
  const seasonal = products.find((p) => p.seasonality && !NON_SEASONAL.test(p.seasonality.trim()));
  if (seasonal && list.length < 7) {
    const ch = topSocial ?? channels[0];
    if (ch) {
      list.push({
        ...base,
        id: id(),
        name: `حملة موسمية: «${seasonal.name}»`,
        product: seasonal.name,
        objective: "الاستفادة من ذروة الطلب الموسمي",
        channel: ch.label,
        channelId: ch.id,
        audience: audienceLabel,
        message: `جاهز لموسم ${seasonal.seasonality}`,
        cta: "احجز/اطلب مبكرًا",
        isPaid: false,
        startMonth: 1,
        endMonth: m,
        periodNote: `قبل الموسم بأسبوعين حتى نهايته (${seasonal.seasonality})`,
        kpi: "الطلبات خلال الموسم",
        responsible: r.responsible("content"),
      });
    }
  }
  if (P2 && list.length < 7 && m >= 3 && topSocial) {
    list.push({
      ...base,
      id: id(),
      name: `حملة تعليمية حول «${P2}»`,
      product: P2,
      objective: "التعريف بالعرض الثاني وتنويع الإيراد",
      channel: topSocial.label,
      channelId: topSocial.id,
      audience: audienceLabel,
      message: `متى يكون «${P2}» الخيار الأنسب لك`,
      cta: "اسألنا عن التفاصيل",
      isPaid: false,
      startMonth: Math.ceil(m / 2),
      endMonth: Math.min(m, Math.ceil(m / 2) + 1),
      kpi: "الاستفسارات عن العرض",
      responsible: r.responsible("content"),
    });
  }

  // Distribute each paid media category across the paid campaigns on that channel, month by month.
  if (!budget.isZero) {
    budget.categories
      .filter((c) => c.kind === "media")
      .forEach((cat) => {
        const camps = list.filter((cp) => cp.isPaid && cp.channelId && MEDIA_CATEGORY_FOR_CHANNEL[cp.channelId] === cat.id);
        cat.monthlyMinor.forEach((cell, mi) => {
          const active = camps.filter((cp) => cp.startMonth <= mi + 1 && cp.endMonth >= mi + 1);
          const split = largestRemainder(cell, active.map(() => 1));
          active.forEach((cp, k) => (cp.budgetMinor += split[k] ?? 0));
        });
      });
  }
  return list;
}
