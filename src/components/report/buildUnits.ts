import { CHANNEL_WEIGHTS } from "@/lib/plan/engine/channelSelection";
import { formatMoney, formatNumber, formatPercent, formatPercentBp, toMinor } from "@/lib/plan/engine/money";
import type { MarketingPlan, Tagged, ValueSource } from "@/lib/plan/engine/types";
import { CMS_OPTIONS, PRICE_COMPARE_OPTIONS, PRIORITY_OPTIONS, labelOf } from "@/lib/plan/options";
import { table, type Cell, type Unit } from "./units";

const SOURCE_LABEL: Record<ValueSource, string> = {
  historical: "تاريخي (مُدخل)",
  manual: "قيمة المستخدم",
  calculated: "محسوب",
  target: "مستهدف",
  assumption: "افتراض تخطيطي",
  missing: "بيانات غير كافية",
};

const tagCell = (x: Tagged): Cell => ({ main: x.text, tag: x.source });

export function buildUnits(plan: MarketingPlan): Unit[] {
  const u: Unit[] = [];
  const { input, budget } = plan;
  const cur = budget.currency;
  const money = (minor: number) => formatMoney(minor, cur);
  let sec = 0;
  const h1 = (text: string) => u.push({ t: "h1", num: String(++sec).padStart(2, "0"), text });
  const h2 = (text: string) => u.push({ t: "h2", text });
  const p = (text: string, muted = false) => u.push({ t: "p", text, ...(muted ? { muted: true } : {}) });
  const space = (h = 10) => u.push({ t: "space", h });

  // ===================== A — Complete plan =====================
  u.push({ t: "deliverable", code: "أ", title: "الخطة التسويقية الرقمية الكاملة", subtitle: `${input.business.name} · ${plan.period.label}` });

  h1("الملخص التنفيذي");
  u.push({
    t: "stats",
    items: [
      { label: "مدة الخطة", value: `${plan.period.months} ${plan.period.months === 1 ? "شهر" : "أشهر"}`, hint: plan.period.start },
      { label: "إجمالي الميزانية", value: budget.isZero ? "0.00" : money(budget.totalMinor), hint: budget.isZero ? "خطة عضوية" : cur.label },
      { label: "القنوات المختارة", value: String(plan.channels.length), hint: plan.channels[0]?.label ?? "" },
      { label: "الحملات", value: String(plan.campaigns.length), hint: `${plan.content.totalPostsPerWeek} منشورات/أسبوع` },
    ],
  });
  space(6);
  plan.executiveSummary.forEach((t) => p(t));

  h1("نظرة عامة على المشروع");
  u.push(
    ...table(
      "overview",
      [{ label: "البند", w: 1 }, { label: "التفاصيل", w: 2.6 }],
      [
        ["اسم المشروع", { main: input.business.name, strong: true }],
        ["نوع النشاط", input.business.activityLabel],
        ["نموذج العمل", input.business.model],
        ["مرحلة المشروع", `${input.business.stageLabel} (حسب تصنيف صاحب المشروع)`],
        ["السوق المستهدف", input.business.markets.join("، ")],
        ["الموقع الإلكتروني", input.business.website ? `${input.business.website.replace(/^https?:\/\//, "")} (معلوماتي — لم يتم فحصه)` : "لا يوجد"],
        ["منصة الموقع", labelOf(CMS_OPTIONS, input.current.cms)],
        ["التصنيف", plan.diagnosis.classification],
      ],
    ),
  );
  plan.diagnosis.overview.forEach((t) => p(t));
  if (plan.diagnosis.challenges.length) {
    h2("التحديات التسويقية الرئيسية");
    plan.diagnosis.challenges.forEach((t, i) => u.push({ t: "bullet", text: t, num: i + 1 }));
    space();
  }
  h2("اقتصاديات المنتجات والخدمات");
  u.push(
    ...table(
      "products",
      [
        { label: "المنتج / الخدمة", w: 2 },
        { label: "السعر", w: 1.1 },
        { label: "التكلفة", w: 1.1 },
        { label: "المساهمة لكل بيع", w: 1.2 },
        { label: "هامش المساهمة", w: 1 },
        { label: "الأولوية", w: 0.8 },
        { label: "ترتيب الترويج", w: 0.8 },
      ],
      [...plan.productAnalysis]
        .sort((a, b) => a.rank - b.rank)
        .map((pr) => [
          { main: pr.name, strong: true, ...(pr.seasonality ? { sub: `الموسمية: ${pr.seasonality}` } : {}) },
          pr.price === null ? "غير معروف" : money(toMinor(pr.price)),
          pr.cost === null ? "غير معروف" : money(toMinor(pr.cost)),
          pr.contribution === null ? "بيانات غير كافية" : money(toMinor(pr.contribution)),
          pr.effectiveMargin === null
            ? "بيانات غير كافية"
            : { main: formatPercent(pr.effectiveMargin), sub: SOURCE_LABEL[pr.marginSource] },
          labelOf(PRIORITY_OPTIONS, pr.priority),
          String(pr.rank),
        ]),
    ),
  );
  p("المساهمة = سعر البيع − التكلفة المتغيرة لكل بيع؛ هامش المساهمة = المساهمة ÷ السعر × 100. ترتيب الترويج يجمع أولوية الترويج (60%) والهامش (40%).", true);
  plan.productAnalysis.filter((x) => x.warning).forEach((x) => u.push({ t: "callout", tone: "warn", title: x.name, text: x.warning! }));

  h1("الأهداف التسويقية");
  u.push(
    ...table(
      "goal",
      [{ label: "العنصر", w: 1 }, { label: "القيمة", w: 2.6 }],
      [
        ["الهدف الرئيسي", { main: plan.objectives.mainGoal, strong: true }],
        ["المقياس المستهدف", plan.objectives.measurable],
        ["خط الأساس الحالي", plan.objectives.baseline],
        ["الموعد / المدة", plan.objectives.deadline],
      ],
    ),
  );
  h2("تحليل SMART");
  u.push(
    ...table(
      "smart",
      [{ label: "المعيار", w: 1.3 }, { label: "الحالة", w: 0.7 }, { label: "الملاحظة", w: 3 }],
      plan.objectives.smart.map((s) => [s.label, s.ok ? "مستوفى" : "ناقص", s.note]),
    ),
  );
  if (plan.objectives.missing.length)
    u.push({ t: "callout", tone: "warn", title: "عناصر ناقصة", text: `لم يتم اختلاق أرقام للعناصر الناقصة: ${plan.objectives.missing.join("، ")}. يُنصح باستكمالها بعد قياس الشهر الأول.` });
  if (plan.objectives.rows.length) {
    h2("المستهدفات الرقمية");
    u.push(
      ...table(
        "targets",
        [
          { label: "المؤشر", w: 1.4 },
          { label: "الحالي", w: 0.9 },
          { label: "المستهدف", w: 0.9 },
          { label: "الوحدة", w: 0.8 },
          { label: "التغيير", w: 0.9 },
          { label: "الموعد", w: 1 },
          { label: "طريقة القياس", w: 2.2 },
        ],
        plan.objectives.rows.map((r) => [{ main: r.kpi, strong: true }, r.baseline, r.target, r.unit, r.change, r.deadline, r.measurement]),
      ),
    );
    p("المستهدفات طموحات يحددها صاحب المشروع وليست نتائج مضمونة.", true);
  }

  h1("تحليل الجمهور المستهدف");
  p(plan.audience.summary);
  h2("الشرائح المستهدفة");
  plan.audience.segments.forEach((s) => u.push({ t: "bullet", title: s.name, text: s.description, tag: s.assumption ? "inference" : "user" }));
  space();
  h2("ملف العميل المثالي الأولي");
  const dims: [string, Tagged[]][] = [
    ["الاحتياجات", plan.audience.needs],
    ["دوافع الشراء", plan.audience.motivations],
    ["عوائق الشراء", plan.audience.barriers],
    ["سلوك اتخاذ القرار", plan.audience.decision],
    ["زوايا الرسائل التسويقية", plan.audience.messaging],
  ];
  u.push(
    ...table(
      "icp",
      [{ label: "البعد", w: 1 }, { label: "البند", w: 3.4 }],
      dims.flatMap(([d, items]) => items.map((it, i) => [i === 0 ? { main: d, strong: true } : "", tagCell(it)] as Cell[])),
    ),
  );

  h1("مقارنة المنافسين");
  if (plan.competitors.length === 0) {
    u.push({ t: "callout", tone: "info", text: "لم تُدخل بيانات منافسين. يُوصى برصد 3 منافسين مباشرين خلال الشهر الأول وتحديث هذا القسم." });
  } else {
    u.push(
      ...table(
        "comp",
        [
          { label: "المنافس", w: 1.2 },
          { label: "السعر مقارنة بنا", w: 0.9 },
          { label: "ميزته الرئيسية", w: 0.9 },
          { label: "نقاط القوة", w: 1.6 },
          { label: "نقاط الضعف", w: 1.6 },
          { label: "الأكثر طلبًا", w: 1.3 },
        ],
        plan.competitors.map((c) => [
          { main: c.name, strong: true, ...(c.website ? { sub: c.website.replace(/^https?:\/\//, "") } : {}) },
          labelOf(PRICE_COMPARE_OPTIONS, c.price),
          c.advantageLabel,
          c.strengths.join("، ") || "—",
          c.weaknesses.join("، ") || "—",
          c.topProducts ?? "—",
        ]),
      ),
    );
    p("مصدر البيانات: معرفة صاحب المشروع. لم تتم زيارة مواقع المنافسين أو تحليلها آليًا.", true);
  }

  h1("تحليل SWOT");
  const sw = plan.swot;
  const list = (xs: Tagged[]) => (xs.length ? xs : [{ text: "لم تُحدد بنود", source: "user" as const }]).map((x) => ({ text: x.text, tag: x.source }));
  u.push({ t: "swot", items: [
    { title: "نقاط القوة", tone: "s", list: list(sw.strengths) },
    { title: "نقاط الضعف", tone: "w", list: list(sw.weaknesses) },
  ] });
  u.push({ t: "swot", items: [
    { title: "الفرص", tone: "o", list: list(sw.opportunities) },
    { title: "التهديدات", tone: "t", list: list(sw.threats) },
  ] });
  p("البنود المعلّمة «من المدخلات» أدخلها صاحب المشروع، والمعلّمة «استنتاج» مستخلصة من بقية البيانات.", true);
  h2("الانعكاسات الاستراتيجية");
  sw.implications.forEach((im) => u.push({ t: "bullet", title: im.title, text: im.text }));
  space();

  h1("القنوات التسويقية الموصى بها");
  u.push(
    ...table(
      "chsum",
      [{ label: "القناة", w: 1.8 }, { label: "النوع", w: 0.8 }, { label: "الأولوية", w: 0.8 }, { label: "الدرجة", w: 0.7 }, { label: "الهدف", w: 2.4 }],
      plan.channels.map((c) => [
        { main: c.label, strong: true },
        c.kind === "paid" ? "مدفوعة" : c.kind === "owned" ? "مملوكة" : "عضوية",
        c.priority,
        `${c.score}/100`,
        c.objective,
      ]),
    ),
  );
  plan.channels.forEach((c) =>
    u.push({
      t: "card",
      title: c.label,
      badge: `أولوية ${c.priority} · ${c.score}/100`,
      sub: c.reason,
      rows: [
        ["الهدف", c.objective],
        ["الأساليب الرئيسية", c.tactics.join(" • ")],
        ["الموارد المطلوبة", c.resources.join("، ")],
        ["مؤشرات الأداء", c.kpis.join("، ")],
        ["التكرار المقترح", c.frequency],
        ...(c.prerequisite ? ([["متطلب مسبق", c.prerequisite]] as [string, string][]) : []),
      ],
    }),
  );
  const excluded = plan.channelScores.filter((s) => !s.selected);
  if (excluded.length) {
    h2("قنوات لم تُختر وأسباب ذلك");
    u.push(
      ...table(
        "chx",
        [{ label: "القناة", w: 1.5 }, { label: "السبب", w: 3 }],
        excluded.map((s) => [
          s.label,
          s.ineligibleReason ?? (s.score < 55 ? `الدرجة ${s.score}/100 أقل من حد الاختيار` : `الدرجة ${s.score}/100 — تجاوز الحد الأقصى للقنوات أو للقنوات المدفوعة وفق الموارد`),
        ]),
      ),
    );
  }

  h1("الاستراتيجية الرقمية");
  u.push({ t: "callout", tone: "info", title: "التموضع المقترح", text: plan.strategy.positioning });
  plan.strategy.pillars.forEach((pl) => u.push({ t: "bullet", title: pl.title, text: pl.text }));
  space();
  h2("مسار العميل والقنوات");
  u.push(
    ...table(
      "funnel",
      [{ label: "المرحلة", w: 1 }, { label: "الهدف", w: 1.3 }, { label: "القنوات", w: 2 }, { label: "الرسالة", w: 1.6 }],
      plan.strategy.funnel.map((f) => [{ main: f.stage, strong: true }, f.goal, f.channels, f.message]),
    ),
  );

  h1("الحملات المختارة");
  if (plan.campaigns.length === 0) p("لا توجد حملات مقترحة بالبيانات الحالية.");
  plan.campaigns.forEach((c) =>
    u.push({
      t: "card",
      title: c.name,
      badge: c.isPaid ? money(c.budgetMinor) : "بدون إنفاق إعلاني",
      rows: [
        ["المنتج / الخدمة", c.product],
        ["الهدف", c.objective],
        ["القناة", c.channel],
        ["الجمهور", c.audience],
        ["الرسالة الرئيسية", c.message],
        ["الدعوة للإجراء", c.cta],
        ["الميزانية المخططة", c.isPaid ? money(c.budgetMinor) : "0.00 — تنفيذ عضوي"],
        ["الفترة", c.periodNote ?? (c.startMonth === c.endMonth ? `الشهر ${c.startMonth}` : `من الشهر ${c.startMonth} إلى الشهر ${c.endMonth}`)],
        ["مؤشر الأداء", c.kpi],
        ["المسؤول", c.responsible],
      ],
    }),
  );
  p("لا تتضمن الحملات أي ضمانات للعائد؛ تُقيَّم بالمؤشرات المذكورة وتُعدّل شهريًا.", true);

  h1("الجدول الزمني للتنفيذ");
  u.push(
    ...table(
      "sched",
      [{ label: "الفترة", w: 0.7 }, { label: "المرحلة", w: 1 }, { label: "الأنشطة الرئيسية", w: 3 }, { label: "المسؤول", w: 1 }, { label: "المخرجات", w: 1.3 }],
      plan.schedule.map((s) => [{ main: s.period, strong: true }, s.phase, s.activities, s.responsible, s.output]),
    ),
  );

  h1("مؤشرات الأداء وخطة القياس");
  u.push(
    ...table(
      "kpis",
      [{ label: "المؤشر", w: 1.6 }, { label: "الأداة / المصدر", w: 1.6 }, { label: "خط الأساس", w: 1 }, { label: "المستهدف", w: 1.1 }, { label: "التكرار", w: 0.9 }, { label: "نوع القيمة", w: 1 }],
      plan.kpis.map((k) => [{ main: k.kpi, strong: true }, k.tool, k.baseline, k.target, k.frequency, k.type]),
    ),
  );
  h2("المؤشرات المالية والأداء الحالي");
  u.push(
    ...table(
      "metrics",
      [{ label: "المؤشر", w: 1.5 }, { label: "القيمة", w: 1.2 }, { label: "المصدر", w: 1 }, { label: "المعادلة", w: 1.6 }, { label: "ملاحظة", w: 1.6 }],
      plan.metrics.map((m) => [{ main: m.label, strong: true }, m.display, SOURCE_LABEL[m.source], m.formula, m.note ?? "—"]),
    ),
  );
  const be = plan.productAnalysis.filter((x) => x.breakEvenRoas !== null || x.contribution !== null);
  if (be.length) {
    h2("حدود التعادل للإعلانات (قيم محسوبة)");
    u.push(
      ...table(
        "be",
        [{ label: "المنتج", w: 1.6 }, { label: "أقصى تكلفة اكتساب لكل بيع", w: 1.6 }, { label: "ROAS للتعادل", w: 1.2 }],
        be.map((x) => [
          x.name,
          x.contribution !== null && x.contribution > 0 ? money(toMinor(x.contribution)) : "لا يُنصح بالإعلان",
          x.breakEvenRoas !== null ? `${x.breakEvenRoas.toFixed(2)}x` : "بيانات غير كافية",
        ]),
      ),
    );
    p("أقصى تكلفة اكتساب = المساهمة لكل بيع (بدون افتراض قيمة عمر العميل). ROAS للتعادل = 100 ÷ هامش المساهمة.", true);
  }
  plan.warnings.forEach((w) => u.push({ t: "callout", tone: "warn", text: w }));

  h1("المخاطر والإجراءات التصحيحية");
  u.push(
    ...table(
      "risks",
      [{ label: "الخطر", w: 1.2 }, { label: "السبب", w: 1.5 }, { label: "الإجراء التصحيحي", w: 3 }],
      plan.risks.map((r) => [{ main: r.risk, strong: true }, r.cause, r.action]),
    ),
  );

  h1("أولويات التنفيذ النهائية");
  plan.priorities.forEach((t, i) => u.push({ t: "bullet", text: t, num: i + 1 }));

  // ===================== B — Content plan =====================
  const c = plan.content;
  u.push({ t: "pagebreak" });
  u.push({ t: "deliverable", code: "ب", title: "خطة محتوى التواصل الاجتماعي", subtitle: `${c.platforms.map((x) => x.platform).join(" · ")} · ${plan.period.months} ${plan.period.months === 1 ? "شهر" : "أشهر"}` });
  h1("المنصات ومعدل النشر");
  u.push(
    ...table(
      "plat",
      [{ label: "المنصة", w: 1 }, { label: "منشورات أسبوعيًا", w: 1 }, { label: "الصيغ المقترحة", w: 3 }],
      [
        ...c.platforms.map((x) => [{ main: x.platform, strong: true }, String(x.postsPerWeek), x.formats.join("، ")] as Cell[]),
        [{ main: "الإجمالي", strong: true }, { main: String(c.totalPostsPerWeek), strong: true }, ""],
      ],
      { emphasisLast: true },
    ),
  );
  u.push({ t: "callout", tone: "info", text: c.capacityNote });
  h1("محاور المحتوى");
  u.push(
    ...table(
      "pillars",
      [{ label: "المحور", w: 1.2 }, { label: "الوصف", w: 3 }, { label: "الهدف", w: 1 }],
      c.pillars.map((x) => [{ main: x.label, strong: true }, x.description, x.goal]),
    ),
  );
  h1("الثيمات الشهرية");
  u.push(
    ...table(
      "themes",
      [{ label: "الشهر", w: 1 }, { label: "الثيمة", w: 4 }],
      c.monthThemes.map((x) => [{ main: x.label, strong: true }, x.theme]),
    ),
  );
  h1("تقويم الشهر الأول (مفصّل)");
  u.push(
    ...table(
      "m1",
      [
        { label: "التاريخ / المنصة", w: 1.05 },
        { label: "المحور / الصيغة", w: 1 },
        { label: "الموضوع والخطاف", w: 2 },
        { label: "الوصف", w: 1.7 },
        { label: "الدعوة للإجراء", w: 1 },
        { label: "الهدف / المؤشر", w: 1 },
        { label: "المسؤول", w: 0.85 },
      ],
      c.firstMonth.map((e) => [
        { main: e.date, sub: `${e.dayName} · ${e.platform}` },
        { main: e.pillar, sub: e.format },
        { main: e.topic, sub: `«${e.hook}»`, strong: true },
        e.description,
        e.cta,
        { main: e.objective, sub: e.kpi },
        { main: e.responsible, sub: e.audience },
      ]),
    ),
  );
  if (c.laterMonths.length) {
    h1("التقويم الشهري لبقية مدة الخطة");
    p(`معدل النشر الأسبوعي ثابت: ${c.laterMonths[0]!.formats}. لكل أسبوع موضوع رئيسي يُكيَّف لكل منصة.`, true);
    u.push(
      ...table(
        "later",
        [
          { label: "الشهر / الأسبوع", w: 0.9 },
          { label: "الثيمة / المحور", w: 1.4 },
          { label: "الموضوع الرئيسي", w: 2.1 },
          { label: "الخطاف المقترح", w: 1.6 },
          { label: "الدعوة للإجراء", w: 1.1 },
          { label: "الهدف", w: 0.9 },
        ],
        c.laterMonths.map((r) => [
          { main: r.monthLabel, sub: `الأسبوع ${r.week}` },
          { main: r.theme, sub: r.pillar },
          { main: r.topic, strong: true },
          `«${r.hook}»`,
          r.cta,
          r.objective,
        ]),
      ),
    );
  }
  p("مفاهيم الدليل الاجتماعي والتقييمات تُنفذ فقط بمحتوى حقيقي وبموافقة أصحابه — لا تتضمن الخطة شهادات عملاء مختلقة.", true);

  // ===================== C — ICP worksheet =====================
  u.push({ t: "pagebreak" });
  u.push({ t: "deliverable", code: "ج", title: "نموذج العميل المثالي — يُعبّأ بواسطة العميل", subtitle: "ورقة عمل للطباعة والتعبئة اليدوية" });
  u.push({ t: "callout", tone: "info", text: "هذه ورقة عمل قابلة للطباعة والتعبئة يدويًا (وليست نموذجًا رقميًا تفاعليًا). اتركها فارغة واملأها بناءً على حديثك مع عملاء حقيقيين." });
  space(6);
  [
    ["اسم الشريحة المستهدفة", 1],
    ["العمر", 1],
    ["الموقع الجغرافي", 1],
    ["الجنس", 1],
    ["الوظيفة أو النشاط", 1],
    ["مستوى الدخل", 1],
    ["الاهتمامات", 2],
    ["المشكلة الأساسية", 2],
    ["الدافع للشراء", 2],
    ["الاعتراضات المحتملة", 2],
    ["القنوات المفضلة", 2],
    ["طريقة اتخاذ قرار الشراء", 2],
    ["الرسالة التسويقية المناسبة", 2],
    ["ملاحظات إضافية", 3],
  ].forEach(([label, lines]) => u.push({ t: "field", label: label as string, lines: lines as number }));

  // ===================== D — Budget =====================
  u.push({ t: "pagebreak" });
  u.push({ t: "deliverable", code: "د", title: "الميزانية المالية التفصيلية", subtitle: `${cur.label} (${cur.code}) · ${budget.period === "monthly" ? "ميزانية شهرية" : "ميزانية إجمالية"}` });
  h1("ملخص الميزانية");
  u.push({
    t: "stats",
    items: [
      { label: "الميزانية المُدخلة", value: money(budget.inputAmountMinor), hint: budget.period === "monthly" ? "شهريًا" : "إجمالي الخطة" },
      { label: "العملة", value: cur.code, hint: cur.label },
      { label: budget.period === "monthly" ? "الميزانية الشهرية" : "المتوسط الشهري", value: budget.period === "monthly" ? money(budget.inputAmountMinor) : money(budget.monthlyAverageMinor), hint: budget.period === "monthly" ? "ثابتة" : "تقريبي للعرض" },
      { label: "إجمالي الخطة", value: money(budget.totalMinor), hint: `${budget.months} ${budget.months === 1 ? "شهر" : "أشهر"}` },
    ],
  });
  space(6);
  budget.notes.forEach((n) => u.push({ t: "bullet", text: n }));
  space();
  if (budget.isZero) {
    h1("خطة التنفيذ بدون تكلفة إعلانية");
    u.push(
      ...table(
        "zero",
        [{ label: "الإجراء", w: 2 }, { label: "ملاحظة التكلفة", w: 2 }],
        budget.zeroCostActions.map((a) => [{ main: a.action, strong: true }, a.costNote]),
      ),
    );
  } else {
    h1("توزيع الميزانية حسب البند");
    u.push({
      t: "bars",
      items: budget.categories.map((x) => ({ label: x.label, pct: x.percentBp / 100, value: `${formatPercentBp(x.percentBp)} · ${money(x.totalMinor)}` })),
    });
    space(8);
    const kindLabel = { media: "إنفاق إعلاني", execution: "تنفيذ وخدمات", tools: "أدوات" } as const;
    u.push(
      ...table(
        "cats",
        [{ label: "البند", w: 2.2 }, { label: "النوع", w: 1 }, { label: "النسبة", w: 0.8 }, { label: "الإجمالي", w: 1.3 }, { label: "المتوسط الشهري", w: 1.3 }],
        [
          ...budget.categories.map((x) => [
            { main: x.label, strong: true },
            kindLabel[x.kind],
            formatPercentBp(x.percentBp),
            money(x.totalMinor),
            money(Math.floor(x.totalMinor / budget.months)),
          ] as Cell[]),
          [{ main: "الإجمالي", strong: true }, "", { main: "100.00%", strong: true }, { main: money(budget.totalMinor), strong: true }, ""],
        ],
        { emphasisLast: true },
      ),
    );
    u.push(
      ...table(
        "kinds",
        [{ label: "التصنيف", w: 2 }, { label: "المبلغ", w: 1.5 }],
        [
          ["الإنفاق الإعلاني المباشر (Media)", money(budget.mediaMinor)],
          ["التنفيذ والخدمات", money(budget.executionMinor)],
          ["الأدوات", money(budget.toolsMinor)],
          [{ main: "الإجمالي", strong: true }, { main: money(budget.mediaMinor + budget.executionMinor + budget.toolsMinor), strong: true }],
        ],
        { emphasisLast: true },
      ),
    );
    h1("الجدول المالي الشهري");
    for (let start = 0; start < budget.months; start += 6) {
      const idx = Array.from({ length: Math.min(6, budget.months - start) }, (_, k) => start + k);
      u.push(
        ...table(
          `monthly-${start}`,
          [{ label: "البند", w: 1.9 }, ...idx.map((i) => ({ label: `الشهر ${i + 1}`, w: 1 }))],
          [
            ...budget.categories.map((x) => [{ main: x.label, strong: true } as Cell, ...idx.map((i) => formatNumber((x.monthlyMinor[i] ?? 0) / 100))]),
            [{ main: "إجمالي الشهر", strong: true }, ...idx.map((i) => ({ main: formatNumber((budget.monthTotalsMinor[i] ?? 0) / 100), strong: true }))],
          ],
          { emphasisLast: true },
        ),
      );
    }
    p(`المبالغ بعملة ${cur.code}. توزيع الكسور بطريقة «أكبر باقٍ» لضمان أن مجموع البنود يساوي الإجمالي بدقة.`, true);
    const paid = plan.campaigns.filter((x) => x.isPaid);
    if (paid.length) {
      h1("الميزانية حسب الحملة");
      u.push(
        ...table(
          "campb",
          [{ label: "الحملة", w: 2.4 }, { label: "القناة", w: 1.4 }, { label: "الفترة", w: 1 }, { label: "الميزانية", w: 1.2 }],
          [
            ...paid.map((x) => [{ main: x.name, strong: true }, x.channel, `الشهر ${x.startMonth}–${x.endMonth}`, money(x.budgetMinor)] as Cell[]),
            [{ main: "إجمالي الإنفاق الإعلاني", strong: true }, "", "", { main: money(paid.reduce((s, x) => s + x.budgetMinor, 0)), strong: true }],
          ],
          { emphasisLast: true },
        ),
      );
    }
    h1("مبررات التوزيع");
    u.push(
      ...table(
        "why",
        [{ label: "البند", w: 1.5 }, { label: "المبرر", w: 3 }],
        budget.categories.map((x) => [{ main: x.label, strong: true }, x.rationale]),
      ),
    );
    const sumCats = budget.categories.reduce((s, x) => s + x.totalMinor, 0);
    u.push({
      t: "callout",
      tone: sumCats === budget.totalMinor ? "success" : "warn",
      title: "مطابقة مالية",
      text: `مجموع البنود ${money(sumCats)} = إجمالي الميزانية ${money(budget.totalMinor)}، ومجموع النسب 100.00%. لا تتجاوز الخطة الميزانية المحددة.`,
    });
  }

  // ===================== E — Responsibilities =====================
  u.push({ t: "pagebreak" });
  u.push({ t: "deliverable", code: "هـ", title: "مصفوفة المسؤوليات", subtitle: `نموذج التنفيذ: ${input.budget.executorLabel}` });
  p(`الأدوار المستخدمة: ${plan.roles.join("، ")}. لا تتضمن الخطة أسماء أشخاص؛ يُسند كل دور داخليًا. عمود الحالة للمتابعة اليدوية.`);
  u.push(
    ...table(
      "raci",
      [
        { label: "النشاط", w: 2 },
        { label: "المسؤول", w: 1 },
        { label: "الداعم", w: 1 },
        { label: "المخرج المتوقع", w: 1.5 },
        { label: "الفترة", w: 1 },
        { label: "المؤشر", w: 1.1 },
        { label: "الحالة", w: 0.7 },
      ],
      plan.responsibilities.map((r) => [{ main: r.activity, strong: true }, r.responsible, r.support, r.deliverable, r.period, r.kpi, "☐"]),
    ),
  );

  // ===================== Appendix =====================
  h1("ملحق: المنهجية والافتراضات");
  p(`تُقيَّم كل قناة على خمسة عوامل (0–10) ثم تُجمع بالأوزان: الأهداف ${CHANNEL_WEIGHTS.goal * 100}%، الجمهور ${CHANNEL_WEIGHTS.audience * 100}%، الميزانية ${CHANNEL_WEIGHTS.budget * 100}%، سرعة النتائج ${CHANNEL_WEIGHTS.time * 100}%، قدرة التنفيذ ${CHANNEL_WEIGHTS.execution * 100}%.`);
  u.push(
    ...table(
      "scores",
      [
        { label: "القناة", w: 1.9 },
        { label: "الأهداف", w: 0.7 },
        { label: "الجمهور", w: 0.7 },
        { label: "الميزانية", w: 0.7 },
        { label: "الوقت", w: 0.7 },
        { label: "التنفيذ", w: 0.7 },
        { label: "الدرجة", w: 0.7 },
        { label: "الحالة", w: 1.1 },
      ],
      plan.channelScores.map((s) => [
        { main: s.label, strong: s.selected },
        s.factors.goal.toFixed(1),
        s.factors.audience.toFixed(1),
        s.factors.budget.toFixed(1),
        s.factors.time.toFixed(1),
        s.factors.execution.toFixed(1),
        s.eligible ? String(s.score) : "—",
        s.selected ? "مختارة" : s.eligible ? "غير مختارة" : "غير مؤهلة",
      ]),
    ),
  );
  plan.assumptions.forEach((a) => u.push({ t: "bullet", text: a }));
  space();
  u.push({ t: "callout", tone: "info", text: "أُعدّت هذه الخطة آليًا بواسطة SID Marketing Plan Generator باستخدام قواعد تخطيط حتمية ومعادلات موثقة على البيانات المُدخلة فقط. لا تستخدم ذكاءً اصطناعيًا أو بيانات سوق حية، ولا تمثل توقعات إيرادات مضمونة." });
  return u;
}
