import { buildAudience } from "./audienceEngine";
import { allocateBudget } from "./budgetAllocation";
import { diagnoseBusiness } from "./businessDiagnosis";
import { planCampaigns } from "./campaignPlanner";
import { CHANNEL_WEIGHTS, SELECTION_THRESHOLD, buildRecommendations, channelIsSocial, scoreChannels, selectChannels } from "./channelSelection";
import { buildContentPlan, postsPerPlatform } from "./contentPlanner";
import { buildResponsibilities, buildSchedule, roleResolver } from "./executionPlanner";
import { analyzeProducts, currentMetrics } from "./financialMetrics";
import { formatMoney, formatPercent, formatPercentBp, toMinor } from "./money";
import { addDays, addMonths, normalizeInput } from "./normalize";
import { GOAL_LABEL, buildObjectives } from "./objectivesEngine";
import { buildSwot } from "./swotEngine";
import type { KpiRow, MarketingPlan, PlanInput, RiskRow } from "./types";
import type { PlanFormValues } from "../schema";

export * from "./types";

function buildKpis(plan: Pick<MarketingPlan, "objectives" | "channels" | "metrics">): KpiRow[] {
  const rows: KpiRow[] = plan.objectives.rows.map((r) => ({
    kpi: r.kpi,
    tool: r.measurement,
    baseline: r.baseline,
    target: r.target === "غير محدد" ? "غير محدد" : `${r.target} ${r.unit === "—" ? "" : r.unit}`.trim(),
    frequency: "أسبوعيًا مع تقرير شهري",
    type: r.baseline === "غير معروف" ? "مستهدف من المستخدم (بدون خط أساس)" : "تاريخي ← مستهدف",
  }));
  const seen = new Set(rows.map((r) => r.kpi));
  plan.channels.forEach((c) => {
    c.kpis.slice(0, 2).forEach((k) => {
      const name = `${k} — ${c.label}`;
      if (seen.has(name)) return;
      seen.add(name);
      rows.push({
        kpi: name,
        tool: c.kind === "paid" ? "مدير الإعلانات" : channelIsSocial(c.id) ? "إحصاءات المنصة" : "GA4 / أداة القناة",
        baseline: "يُقاس في الشهر الأول",
        target: "يُحدد بعد قياس خط الأساس",
        frequency: c.kind === "paid" ? "يوميًا/أسبوعيًا" : "أسبوعيًا",
        type: "مؤشر تشغيلي",
      });
    });
  });
  const cr = plan.metrics.find((m) => m.label === "معدل التحويل الحالي");
  if (cr) {
    rows.push({
      kpi: "معدل التحويل",
      tool: "GA4 أو سجل يدوي: التحويلات ÷ الزيارات × 100",
      baseline: cr.display,
      target: "تحسين تدريجي يُحدد بعد الشهر الأول",
      frequency: "شهريًا",
      type: cr.source === "manual" ? "قيمة المستخدم" : cr.source === "calculated" ? "محسوب" : "بيانات غير كافية",
    });
  }
  return rows;
}

function buildRisks(input: PlanInput, plan: Pick<MarketingPlan, "diagnosis" | "channels" | "productAnalysis" | "budget" | "content">): RiskRow[] {
  const risks: RiskRow[] = [];
  const d = plan.diagnosis;
  if (d.budgetTier === "zero")
    risks.push({ risk: "بطء النتائج", cause: "الاعتماد على النمو العضوي فقط", action: "الالتزام بجدول النشر وقياس الأداء شهريًا والنظر في ميزانية تجريبية صغيرة لاحقًا" });
  if (input.budget.executor === "owner" && (input.budget.teamSize ?? 1) <= 1)
    risks.push({ risk: "الإرهاق وعدم الاستمرارية", cause: "تنفيذ الخطة بواسطة شخص واحد", action: "تجهيز المحتوى دفعة واحدة أسبوعيًا والجدولة المسبقة وتقليل المنصات عند الحاجة" });
  if (input.current.analytics.length === 0)
    risks.push({ risk: "قرارات بدون بيانات", cause: "لا توجد أدوات قياس", action: "تفعيل أدوات القياس في الأسبوع الأول قبل أي إنفاق" });
  if (!input.business.hasWebsite)
    risks.push({ risk: "الاعتماد على منصات خارجية", cause: "لا يوجد موقع مملوك", action: "جمع بيانات العملاء (بموافقتهم) وتقييم إنشاء صفحة هبوط" });
  if (!d.hasHistory)
    risks.push({ risk: "مستهدفات غير واقعية", cause: "غياب البيانات التاريخية", action: "اعتبار مستهدفات الشهر الأول تجريبية ومراجعتها بعد القياس" });
  if (plan.productAnalysis.some((p) => p.contribution !== null && p.contribution <= 0))
    risks.push({ risk: "خسارة مع كل عملية بيع مدفوعة", cause: "هامش مساهمة صفري أو سالب لبعض العروض", action: "استبعادها من الإعلانات المدفوعة ومراجعة التسعير أو التكلفة" });
  if (plan.channels.some((c) => c.kind === "paid")) {
    const top = [...plan.productAnalysis].sort((a, b) => a.rank - b.rank)[0];
    risks.push({
      risk: "تكلفة اكتساب أعلى من الربح",
      cause: "ارتفاع تكلفة الإعلانات أو ضعف التحويل",
      action:
        top && top.contribution !== null && top.contribution > 0
          ? `إيقاف أو تعديل أي إعلان تتجاوز تكلفة اكتساب العميل فيه ${formatMoney(toMinor(top.contribution), input.budget.currency)} (مساهمة «${top.name}» لكل بيع) ما لم تُبرَّر بقيمة عمر عميل موثقة`
          : "تحديد سقف لتكلفة الاكتساب بعد حساب هامش المساهمة، وإيقاف الإعلانات التي تتجاوزه",
    });
  }
  if (input.competition.competitors.some((c) => c.price === "cheaper"))
    risks.push({ risk: "حرب أسعار", cause: "منافسون بأسعار أقل", action: "التركيز على القيمة والضمانات والباقات بدل خفض السعر" });
  if (plan.productAnalysis.some((p) => p.seasonality))
    risks.push({ risk: "تذبذب الطلب الموسمي", cause: "عروض موسمية", action: "التحضير للمواسم مبكرًا وتنويع المحتوى خارج المواسم" });
  if (input.current.platforms.length > 3)
    risks.push({ risk: "تشتت الجهد", cause: `${input.current.platforms.length} منصات للمحتوى`, action: "مراجعة أداء المنصات شهريًا وإيقاف الأضعف" });
  risks.push({ risk: "انخفاض جودة المحتوى مع الوقت", cause: "تكرار الأفكار", action: "تحديث بنك الأفكار شهريًا من أسئلة العملاء الفعلية" });
  return risks;
}

export function buildMarketingPlan(values: PlanFormValues, now: Date = new Date()): MarketingPlan {
  const input = normalizeInput(values);
  const products = analyzeProducts(input.products);
  const diagnosis = diagnoseBusiness(input, products);
  const objectives = buildObjectives(input);
  const audience = buildAudience(input);
  const swot = buildSwot(input, products);
  const tier = diagnosis.budgetTier;
  const scores = selectChannels(input, scoreChannels(input, objectives.goalTypes, tier), tier);
  const posts = postsPerPlatform(input);
  const channels = buildRecommendations(input, scores, objectives.goalTypes, products, posts);
  const budget = allocateBudget(input, channels, products);
  const campaigns = planCampaigns(input, channels, objectives.goalTypes, products, budget, audience.primarySegmentName);
  const roles = roleResolver(input);
  const content = buildContentPlan(input, objectives.goalTypes, products, (t) => roles.responsible(t), audience.primarySegmentName);
  const { metrics, warnings } = currentMetrics(input);
  products.forEach((p) => p.warning && warnings.push(`${p.name}: ${p.warning}`));

  const months = input.budget.months;
  const end = addDays(addMonths(input.budget.startDate, months), -1);
  const cur = input.budget.currency;

  const channelNames = channels.map((c) => c.label);
  const exec: string[] = [];
  exec.push(
    `تقدّم هذه الخطة استراتيجية تسويق رقمي لمدة ${months} ${months === 1 ? "شهر" : months <= 10 ? "أشهر" : "شهرًا"} لـ«${input.business.name}» (${diagnosis.classification}) تبدأ في ${input.budget.startDate} وتنتهي في ${end}، وتستهدف ${input.business.markets.join("، ")}.`,
  );
  exec.push(
    `الهدف الرئيسي: ${objectives.mainGoal}.${objectives.missing.length ? ` عناصر SMART الناقصة: ${objectives.missing.join("، ")} — تم الإبقاء على الهدف كما أُدخل دون اختلاق أرقام.` : ""}`,
  );
  exec.push(
    `تركّز الخطة على ${channelNames.length} ${channelNames.length > 2 ? "قنوات" : "قناة"}: ${channelNames.join("، ")}، بناءً على نظام تقييم موزون (الأهداف 30%، الجمهور 25%، الميزانية 20%، سرعة النتائج 15%، قدرة التنفيذ 10%).`,
  );
  exec.push(
    budget.isZero
      ? "الميزانية التسويقية صفر، لذلك تعتمد الخطة على التسويق العضوي والقنوات المجانية دون أي تخصيص للإعلانات المدفوعة."
      : `إجمالي الميزانية ${formatMoney(budget.totalMinor, cur)} (${input.budget.period === "monthly" ? `${formatMoney(toMinor(input.budget.amount), cur)} شهريًا` : `بمتوسط ${formatMoney(budget.monthlyAverageMinor, cur)} شهريًا`})، منها ${formatMoney(budget.mediaMinor, cur)} إنفاق إعلاني مباشر و${formatMoney(budget.executionMinor + budget.toolsMinor, cur)} للتنفيذ والأدوات.`,
  );
  exec.push(
    `ينفّذ الخطة: ${input.budget.executorLabel}، بمعدل نشر ${content.totalPostsPerWeek} منشورات أسبوعيًا موزعة على المنصات المختارة، مع ${campaigns.length} حملات رئيسية.`,
  );
  exec.push("جميع التوصيات مستخرجة من البيانات المُدخلة وقواعد تخطيط موثقة، ولا تتضمن أبحاث سوق حية أو توقعات إيرادات مضمونة.");

  const funnelChannels = (ids: string[]) =>
    channels.filter((c) => ids.includes(c.id)).map((c) => c.label).join("، ") || "—";
  const strategy: MarketingPlan["strategy"] = {
    positioning: `«${input.business.name}» هو الخيار المناسب لـ${audience.primarySegmentName} الذين يريدون حلًا لـ«${input.audience.problem}»${input.competition.strengths[0] ? `، ويتميز بـ${input.competition.strengths[0]}` : ""}.`,
    pillars: [
      { title: "التأسيس قبل التوسع", text: "تجهيز القياس والحسابات وخطوط الأساس في الشهر الأول، ثم التوسع فيما يثبت جدواه." },
      { title: "التركيز", text: `حصر الجهد في ${channels.length} قنوات مختارة بدل الحضور الضعيف في كل مكان.` },
      { title: "الرسائل المبنية على المشكلة", text: `كل محتوى وإعلان يربط العرض بمشكلة «${input.audience.problem}» ودافع الشراء.` },
      {
        title: "اقتصاديات الوحدة",
        text: budget.isZero
          ? "لا إنفاق إعلاني حاليًا؛ تُقيَّم القنوات المدفوعة لاحقًا بناءً على هامش المساهمة."
          : "لا يُوسَّع الإنفاق الإعلاني إلا عندما تكون تكلفة الاكتساب الفعلية أقل من المساهمة لكل عميل.",
      },
      { title: "التحسين المستمر", text: "مراجعة أسبوعية للمؤشرات التشغيلية وشهرية للأهداف، مع إعادة توزيع الجهد ضمن نفس الميزانية." },
    ],
    funnel: [
      { stage: "الوعي", goal: "الوصول للجمهور المستهدف", channels: funnelChannels(["tiktok", "instagram", "facebook", "snapchat", "youtube", "x", "meta_ads", "pinterest", "local_seo"]), message: "التعريف بالمشكلة والعلامة" },
      { stage: "الاهتمام والتقييم", goal: "بناء الثقة والمقارنة", channels: funnelChannels(["seo", "content", "linkedin", "youtube", "instagram", "email"]), message: "التعليم والدليل والإجابة عن الأسئلة" },
      { stage: "التحويل", goal: input.business.model === "B2B" ? "طلبات عروض واستشارات" : "مبيعات وطلبات", channels: funnelChannels(["google_ads", "meta_ads", "retargeting", "whatsapp", "local_seo"]), message: "عرض واضح ودعوة مباشرة للإجراء" },
      { stage: "الولاء", goal: "تكرار الشراء والإحالات", channels: funnelChannels(["email", "whatsapp", "instagram"]) , message: "خدمة ما بعد البيع وطلب التقييمات الحقيقية" },
    ],
  };

  const partial = { objectives, channels, metrics };
  const kpis = buildKpis(partial);
  const risks = buildRisks(input, { diagnosis, channels, productAnalysis: products, budget, content });

  const priorities: string[] = [];
  if (input.current.analytics.length === 0 && (input.business.hasWebsite || channels.some((c) => c.kind === "paid")))
    priorities.push("تفعيل أدوات القياس والتتبع خلال الأسبوع الأول.");
  priorities.push(`تحسين الحسابات على ${content.platforms.map((p) => p.platform).join("، ")} وتجهيز بنك محتوى الشهر الأول.`);
  priorities.push("قياس خط الأساس لكل مؤشر غير معروف قبل نهاية الشهر الأول.");
  const topCh = channels[0];
  if (topCh) priorities.push(`البدء بالقناة الأعلى أولوية: ${topCh.label}.`);
  const topCamp = campaigns.find((c) => c.isPaid) ?? campaigns[0];
  if (topCamp) priorities.push(`إطلاق «${topCamp.name}» وفق الجدول المحدد.`);
  if (!input.business.hasWebsite) priorities.push("تقييم إنشاء موقع أو صفحة هبوط كمتطلب للمرحلة التالية.");
  priorities.push("مراجعة الأداء شهريًا وتحديث الخطة بناءً على البيانات الفعلية.");

  const assumptions = [
    `أوزان تقييم القنوات (الأهداف ${CHANNEL_WEIGHTS.goal * 100}%، الجمهور ${CHANNEL_WEIGHTS.audience * 100}%، الميزانية ${CHANNEL_WEIGHTS.budget * 100}%، الوقت ${CHANNEL_WEIGHTS.time * 100}%، التنفيذ ${CHANNEL_WEIGHTS.execution * 100}%) افتراضات تصميمية قابلة للتعديل وليست معايير صناعية.`,
    `حد اختيار القناة ${SELECTION_THRESHOLD}/100 بعد تطبيق شروط الأهلية.`,
    diagnosis.budgetTierNote,
    content.capacityNote,
    "مرحلة الشهر (التأسيس/التنفيذ/التقييم) وتوزيع الحملات مبنيان على مدة الخطة المختارة.",
    "لم يتم زيارة مواقع المنافسين أو موقع المشروع؛ جميع بيانات المنافسين من معرفة صاحب المشروع.",
    `أهداف الخطة المستخدمة للتقييم: ${objectives.goalTypes.map((g) => GOAL_LABEL[g]).join("، ")}${objectives.goalTypesInferred ? " (مستنتجة من نموذج العمل لعدم تحديد مستهدفات)" : ""}.`,
  ];

  const generatedDateLabel = now.toISOString().slice(0, 10);
  return {
    id: `${now.getTime()}`,
    generatedAt: now.toISOString(),
    generatedDateLabel,
    input,
    period: { start: input.budget.startDate, end, months, label: `${input.budget.startDate} — ${end}` },
    diagnosis,
    executiveSummary: exec,
    objectives,
    audience,
    competitors: input.competition.competitors,
    swot,
    channels,
    channelScores: scores,
    strategy,
    campaigns,
    schedule: buildSchedule(input, channels, campaigns),
    kpis,
    metrics,
    productAnalysis: products,
    risks,
    priorities,
    content,
    budget,
    responsibilities: buildResponsibilities(input, channels, campaigns),
    roles: roles.roles,
    warnings,
    assumptions,
  };
}

export { formatMoney, formatPercent, formatPercentBp };
