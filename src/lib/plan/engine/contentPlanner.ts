import { addDays, dayName } from "./normalize";
import type { ContentEntry, ContentPillar, ContentPlan, GoalType, MonthlyContentRow, PlanInput, ProductAnalysis } from "./types";
import { PLATFORM_OPTIONS, labelOf, type Platform } from "../options";

const PLATFORM_WEIGHT: Record<Platform, number> = {
  tiktok: 3, instagram: 3, x: 3, facebook: 2, linkedin: 2, snapchat: 2, pinterest: 2, youtube: 1, other: 1,
};
const PLATFORM_MAX: Record<Platform, number> = {
  tiktok: 5, instagram: 5, x: 7, facebook: 4, linkedin: 4, snapchat: 5, pinterest: 4, youtube: 2, other: 3,
};
export const PLATFORM_FORMATS: Record<Platform, string[]> = {
  instagram: ["Reels", "Carousel", "صورة", "Story تفاعلية"],
  tiktok: ["فيديو قصير", "فيديو قصير (تعليمي)", "فيديو قصير (تجربة)"],
  facebook: ["فيديو قصير", "صورة", "منشور نصي مع صورة"],
  linkedin: ["منشور نصي", "Carousel (مستند PDF)", "فيديو قصير"],
  x: ["سلسلة تغريدات", "تغريدة مع صورة", "استطلاع"],
  youtube: ["فيديو تعليمي", "Shorts"],
  snapchat: ["Story", "فيديو قصير"],
  pinterest: ["Pin صورة", "Idea Pin"],
  other: ["منشور"],
};

/** Weekly publishing capacity by execution model (configurable planning assumption). */
export function weeklyCapacity(input: PlanInput): number {
  const { executor, teamSize, productionCapabilities } = input.budget;
  let cap = executor === "agency" ? 14 : executor === "team" ? ((teamSize ?? 2) >= 3 ? 12 : 8) : (teamSize ?? 1) > 1 ? 6 : 4;
  if (productionCapabilities) cap += 2;
  return cap;
}

export function postsPerPlatform(input: PlanInput): Partial<Record<Platform, number>> {
  const plats = input.current.platforms;
  const out: Partial<Record<Platform, number>> = {};
  plats.forEach((p) => (out[p] = 1));
  let remaining = weeklyCapacity(input) - plats.length;
  const order = [...plats].sort((a, b) => PLATFORM_WEIGHT[b] - PLATFORM_WEIGHT[a]);
  let guard = 0;
  while (remaining > 0 && guard < 100) {
    let progressed = false;
    for (const p of order) {
      const steps = PLATFORM_WEIGHT[p] >= 3 ? 2 : 1;
      for (let s = 0; s < steps && remaining > 0; s++) {
        if ((out[p] ?? 0) < PLATFORM_MAX[p]) {
          out[p] = (out[p] ?? 0) + 1;
          remaining -= 1;
          progressed = true;
        }
      }
    }
    if (!progressed) break;
    guard += 1;
  }
  return out;
}

interface TopicCtx {
  brand: string;
  products: string[];
  problem: string;
  reason: string;
  interests: string[];
  activity: string;
  b2b: boolean;
  market: string;
}

type Topic = (c: TopicCtx, product: string) => { topic: string; hook: string; description: string; cta: string };

const TOPICS: Record<string, Topic[]> = {
  edu: [
    (c) => ({ topic: `3 أخطاء شائعة تزيد مشكلة «${c.problem}»`, hook: "هل تقع في أحد هذه الأخطاء دون أن تنتبه؟", description: "شرح مختصر لكل خطأ وبديله الصحيح، بدون بيع مباشر.", cta: "احفظ المنشور للرجوع إليه" }),
    (c) => ({ topic: `دليل سريع: كيف تتعامل مع «${c.problem}» خطوة بخطوة`, hook: "ثلاث خطوات فقط تحتاجها للبداية", description: "محتوى تعليمي عملي يوضح خبرة العلامة في المجال.", cta: "شاركه مع من يحتاجه" }),
    (c) => ({ topic: `معلومة يجهلها كثيرون عن ${c.activity}`, hook: "أغلب الناس لا يعرفون هذه المعلومة", description: "حقيقة عملية من خبرة الفريق مع توضيح أثرها على العميل.", cta: "تابعنا لمزيد من النصائح" }),
    (c) => ({ topic: c.b2b ? `كيف تقيس الشركات أثر حل «${c.problem}»` : `قبل أن تختار حلًا لـ«${c.problem}» اسأل نفسك هذه الأسئلة`, hook: "قائمة تحقق سريعة قبل القرار", description: "قائمة معايير تساعد العميل على اتخاذ قرار واعٍ.", cta: "اكتب لنا سؤالك في التعليقات" }),
  ],
  product: [
    (_c, p) => ({ topic: `تعرّف على «${p}»: لمن صُمم وما الذي يحله`, hook: `لو كنت تبحث عن حل عملي… هذا هو «${p}»`, description: `عرض الفائدة الرئيسية لـ«${p}» وطريقة الاستفادة منه.`, cta: "اطلب الآن / تواصل معنا" }),
    (_c, p) => ({ topic: `«${p}» خطوة بخطوة: كيف تحصل عليه`, hook: "من الطلب حتى الاستلام في أقل من دقيقة", description: "توضيح رحلة الطلب أو الحجز لإزالة الغموض.", cta: "ابدأ طلبك من الرابط" }),
    (c, p) => ({ topic: `لماذا يختار العملاء «${p}» — ${c.reason}`, hook: "السبب الحقيقي الذي يجعل العملاء يعودون", description: "ربط دافع الشراء الذي حدده صاحب المشروع بمزايا العرض.", cta: "اكتشف التفاصيل" }),
    (_c, p) => ({ topic: `تفاصيل لا تظهر في الصور عن «${p}»`, hook: "نظرة أقرب على ما يميزه", description: "لقطات قريبة للجودة والمكونات أو مراحل تقديم الخدمة.", cta: "راسلنا لمعرفة المزيد" }),
  ],
  trust: [
    (c) => ({ topic: `خلف الكواليس: كيف يعمل فريق ${c.brand}`, hook: "هذا ما لا يراه العملاء عادةً", description: "لقطات حقيقية من مراحل العمل تعزز الشفافية.", cta: "تابع القصة" }),
    (c) => ({ topic: `معايير الجودة التي نلتزم بها في ${c.brand}`, hook: "وعدنا لك بثلاث نقاط", description: "شرح الضمانات وسياسات الاسترجاع أو ضمان الخدمة بوضوح.", cta: "اطلع على سياساتنا" }),
    (c) => ({ topic: `قصة تأسيس ${c.brand} ولماذا بدأنا`, hook: "بدأنا لأننا واجهنا نفس المشكلة", description: "قصة صادقة تربط العلامة بمشكلة العميل.", cta: "شاركنا قصتك" }),
  ],
  proof: [
    () => ({ topic: "دعوة العملاء الحقيقيين لمشاركة تجربتهم", hook: "رأيك يهمنا ويساعد غيرك", description: "مفهوم لجمع تقييمات حقيقية — لا تُنشر شهادات إلا بموافقة أصحابها.", cta: "شارك تجربتك أو قيّمنا" }),
    (_c, p) => ({ topic: `إعادة نشر محتوى عميل حقيقي يستخدم «${p}» (بعد إذنه)`, hook: "شكرًا لثقتكم 🙏", description: "مفهوم محتوى مستخدمين؛ يُنفذ فقط عند توفر محتوى حقيقي ومأذون.", cta: "اعرض تجربتك بالإشارة إلينا" }),
    (c) => ({ topic: c.b2b ? "مفهوم دراسة حالة: المشكلة ← الحل ← النتيجة" : "مفهوم «قبل وبعد» بنتائج حقيقية موثّقة", hook: "النتيجة تتحدث", description: "يُعد عند توفر حالة حقيقية بموافقة العميل — بدون أرقام مختلقة.", cta: "اطلب استشارة" }),
  ],
  faq: [
    (c) => ({ topic: "إجابة أكثر سؤال يصلنا من العملاء", hook: "سألتمونا كثيرًا… وهذه الإجابة", description: "جمع الأسئلة الفعلية من الرسائل والتعليقات والرد عليها بوضوح.", cta: "أرسل سؤالك القادم" }),
    (c) => ({ topic: `هل «${c.products[0] ?? c.brand}» مناسب لي؟`, hook: "إليك كيف تعرف خلال 30 ثانية", description: "معالجة اعتراض شائع وتوضيح لمن يناسب العرض ولمن لا يناسب.", cta: "تواصل معنا للاستشارة" }),
    () => ({ topic: "الأسعار وطرق الدفع والتوصيل/التنفيذ بوضوح", hook: "كل ما تحتاج معرفته قبل الطلب", description: "إزالة الحواجز المتعلقة بالسعر والإجراءات.", cta: "اطلع على التفاصيل" }),
  ],
  promo: [
    (_c, p) => ({ topic: `عرض محدود على «${p}»`, hook: "لفترة محدودة فقط", description: "عرض واضح بشروط شفافة ومدة محددة (يحدد صاحب المشروع قيمته).", cta: "استفد من العرض الآن" }),
    (_c, p) => ({ topic: `باقة «${p}» مع إضافة مجانية`, hook: "قيمة أكبر بنفس السعر", description: "زيادة القيمة بدل خفض السعر لحماية هامش الربح.", cta: "اطلب الباقة" }),
  ],
  community: [
    (c) => ({ topic: `استطلاع: ما أكبر تحدٍ يواجهك في ${c.interests[0] ?? c.activity}؟`, hook: "صوّت وشاركنا رأيك", description: "محتوى تفاعلي يجمع رؤى حقيقية عن الجمهور.", cta: "صوّت الآن" }),
    (c) => ({ topic: `نصيحة الأسبوع لمحبي ${c.interests[1] ?? c.interests[0] ?? c.activity}`, hook: "نصيحة سريعة تستحق التجربة", description: "محتوى خفيف مرتبط باهتمامات الجمهور المحددة.", cta: "جرّبها وأخبرنا" }),
    () => ({ topic: "سؤال مفتوح للجمهور حول تجربتهم", hook: "نريد أن نسمع منك", description: "بناء حوار وجمع أفكار لمحتوى قادم.", cta: "اكتب رأيك في التعليقات" }),
  ],
  leadership: [
    (c) => ({ topic: `رأي الخبير: مستقبل ${c.activity} في ${c.market}`, hook: "ثلاث تحولات نراها قادمة", description: "رؤية مبنية على خبرة الفريق — بدون إحصاءات غير موثقة.", cta: "ما رأيك؟ شاركنا" }),
    (c) => ({ topic: `درس تعلمناه من العمل على «${c.problem}»`, hook: "تعلمنا هذا بالطريقة الصعبة", description: "مشاركة تجربة عملية تبني المصداقية لدى صناع القرار.", cta: "تواصل معنا لمناقشة حالتك" }),
  ],
};

export function buildPillars(input: PlanInput, goals: GoalType[]): ContentPillar[] {
  const b2b = input.business.model === "B2B";
  const pillars: ContentPillar[] = [
    { id: "edu", label: "تعليمي", description: `محتوى يساعد الجمهور على فهم ومعالجة «${input.audience.problem}»`, goal: "الوعي والثقة" },
    { id: "product", label: "عرض المنتجات والخدمات", description: "إبراز العروض ذات الأولوية وفوائدها", goal: goals.includes("leads") ? "العملاء المحتملون" : "المبيعات" },
    { id: "trust", label: "بناء الثقة", description: "خلف الكواليس والضمانات وقصة العلامة", goal: "الثقة" },
    { id: "faq", label: "الأسئلة الشائعة والاعتراضات", description: "إزالة الحواجز قبل الشراء", goal: "التحويل" },
    { id: "proof", label: "مفاهيم الدليل الاجتماعي", description: "جمع تقييمات وتجارب حقيقية فقط — بدون شهادات مختلقة", goal: "الثقة والتحويل" },
  ];
  if (b2b) pillars.push({ id: "leadership", label: "الريادة الفكرية", description: "رؤى وخبرات تبني المصداقية لدى صناع القرار", goal: "العملاء المحتملون" });
  else pillars.push({ id: "community", label: "التفاعل والمجتمع", description: "استطلاعات وأسئلة مرتبطة باهتمامات الجمهور", goal: "التفاعل" });
  if (goals.includes("sales") || input.business.activity === "ecommerce")
    pillars.push({ id: "promo", label: "العروض والدعوة للإجراء", description: "عروض محددة المدة بشروط واضحة", goal: "المبيعات" });
  return pillars;
}

function monthThemes(months: number, products: string[]): { month: number; label: string; theme: string }[] {
  const p1 = products[0] ?? "العرض الرئيسي";
  const p2 = products[1] ?? p1;
  const p3 = products[2] ?? p2;
  const base = [
    "التأسيس والتعريف بالعلامة",
    "التعليم وحل المشكلة",
    `إبراز «${p1}»`,
    "بناء الثقة والمصداقية",
    "التحويل والعروض",
    "مراجعة منتصف الخطة وتعزيز الأفضل أداءً",
    `إبراز «${p2}»`,
    "المجتمع والتفاعل",
    "الأسئلة والاعتراضات",
    "الولاء وتكرار الشراء والإحالات",
    `إبراز «${p3}» والعروض الموسمية`,
    "الحصاد والتقييم والاستعداد للمرحلة التالية",
  ];
  const short: Record<number, string[]> = {
    1: ["التأسيس والتعريف والتحويل"],
    2: ["التأسيس والتعريف بالعلامة", `إبراز «${p1}» والتحويل`],
    3: ["التأسيس والتعريف بالعلامة", `التعليم وإبراز «${p1}»`, "التحويل والعروض والتقييم"],
  };
  const list = short[months] ?? base.slice(0, months);
  if (months > 3 && months < 12) list[months - 1] = "التقييم الختامي وتعزيز القنوات الأفضل أداءً";
  return list.map((theme, i) => ({ month: i + 1, label: `الشهر ${i + 1}`, theme }));
}

const THEME_PILLAR_BIAS: string[][] = [
  ["trust", "edu", "product", "community", "leadership"],
  ["edu", "faq", "product"],
  ["product", "proof", "edu"],
  ["trust", "proof", "faq"],
  ["promo", "product", "faq"],
];

const DAY_OFFSETS = [0, 2, 4, 1, 3, 5, 6];

export function buildContentPlan(
  input: PlanInput,
  goals: GoalType[],
  products: ProductAnalysis[],
  responsible: (task: "content" | "ads" | "analytics" | "seo") => string,
  audienceLabel: string,
): ContentPlan {
  const perPlatform = postsPerPlatform(input);
  const plats = input.current.platforms;
  const pillars = buildPillars(input, goals);
  const pillarIds = pillars.map((p) => p.id);
  const ranked = [...products].sort((a, b) => a.rank - b.rank).map((p) => p.name);
  const ctx: TopicCtx = {
    brand: input.business.name,
    products: ranked.length ? ranked : [input.business.name],
    problem: input.audience.problem,
    reason: input.audience.buyReason ?? "القيمة التي يقدمها",
    interests: input.audience.interests,
    activity: input.business.activityLabel,
    b2b: input.business.model === "B2B",
    market: input.business.markets[0] ?? "السوق المستهدف",
  };
  const themes = monthThemes(input.budget.months, ctx.products);
  const counters: Record<string, number> = {};
  const nextTopic = (pillarId: string) => {
    const list = TOPICS[pillarId] ?? TOPICS["edu"]!;
    const n = counters[pillarId] ?? 0;
    counters[pillarId] = n + 1;
    const tpl = list[n % list.length]!;
    const product = ctx.products[Math.floor(n / list.length + n) % ctx.products.length]!;
    return tpl(ctx, product);
  };
  const pillarById = new Map(pillars.map((p) => [p.id, p]));
  const platformLabel = (p: Platform) =>
    p === "other" ? (input.current.otherPlatform ?? "منصة أخرى") : labelOf(PLATFORM_OPTIONS, p);
  const KPI_BY_PILLAR: Record<string, string> = {
    edu: "الحفظ والمشاركة", product: "النقرات والرسائل", trust: "معدل التفاعل", faq: "الرسائل والاستفسارات",
    proof: "عدد التقييمات الحقيقية", community: "التعليقات والتصويت", promo: "التحويلات", leadership: "التفاعل وطلبات التواصل",
  };

  // Month 1 — detailed calendar.
  const firstMonth: ContentEntry[] = [];
  let rot = 0;
  for (let week = 1; week <= 4; week++) {
    const bias = THEME_PILLAR_BIAS[0]!.filter((x) => pillarIds.includes(x));
    plats.forEach((p) => {
      const n = perPlatform[p] ?? 1;
      for (let i = 0; i < n; i++) {
        const order = week === 1 ? [...bias, ...pillarIds] : pillarIds;
        const pid = order[(rot + i) % order.length]!;
        rot += 1;
        const pillar = pillarById.get(pid)!;
        const t = nextTopic(pid);
        const formats = PLATFORM_FORMATS[p];
        const date = addDays(input.budget.startDate, (week - 1) * 7 + (DAY_OFFSETS[i % 7] ?? 0));
        firstMonth.push({
          week,
          date,
          dayName: dayName(date),
          platform: platformLabel(p),
          pillar: pillar.label,
          format: formats[(i + week) % formats.length]!,
          topic: t.topic,
          hook: t.hook,
          description: t.description,
          cta: t.cta,
          objective: pillar.goal,
          audience: audienceLabel,
          responsible: responsible("content"),
          kpi: KPI_BY_PILLAR[pid] ?? "التفاعل",
        });
      }
    });
  }
  firstMonth.sort((a, b) => a.date.localeCompare(b.date));

  // Months 2..N — weekly topics per month.
  const laterMonths: MonthlyContentRow[] = [];
  const formatsSummary = plats
    .map((p) => `${platformLabel(p)}: ${PLATFORM_FORMATS[p][0]} ×${perPlatform[p] ?? 1}`)
    .join("، ");
  for (let m = 2; m <= input.budget.months; m++) {
    const theme = themes[m - 1]!;
    const bias = (THEME_PILLAR_BIAS[(m - 1) % THEME_PILLAR_BIAS.length] ?? pillarIds).filter((x) => pillarIds.includes(x));
    const order = bias.length ? [...bias, ...pillarIds.filter((x) => !bias.includes(x))] : pillarIds;
    for (let week = 1; week <= 4; week++) {
      const pid = order[(week - 1 + m) % order.length]!;
      const pillar = pillarById.get(pid)!;
      const t = nextTopic(pid);
      laterMonths.push({
        month: m,
        monthLabel: theme.label,
        week,
        theme: theme.theme,
        pillar: pillar.label,
        topic: t.topic,
        hook: t.hook,
        formats: formatsSummary,
        cta: t.cta,
        objective: pillar.goal,
      });
    }
  }

  const total = plats.reduce((s, p) => s + (perPlatform[p] ?? 1), 0);
  const cap = weeklyCapacity(input);
  return {
    platforms: plats.map((p) => ({ platform: platformLabel(p), postsPerWeek: perPlatform[p] ?? 1, formats: PLATFORM_FORMATS[p] })),
    totalPostsPerWeek: total,
    capacityNote:
      plats.length > cap
        ? `عدد المنصات (${plats.length}) أكبر من الطاقة الأسبوعية المقدّرة (${cap} منشورات)؛ يوصى بالتركيز على أفضل منصتين.`
        : `الطاقة الأسبوعية المقدّرة ${cap} منشورات وفق نموذج التنفيذ (${input.budget.executorLabel}) — افتراض تخطيطي قابل للتعديل.`,
    pillars,
    monthThemes: themes,
    firstMonth,
    laterMonths,
  };
}
