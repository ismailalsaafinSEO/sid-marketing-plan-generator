import { GOAL_LABEL } from "./objectivesEngine";
import type {
  BudgetTier,
  ChannelFactorScores,
  ChannelId,
  ChannelRecommendation,
  ChannelScore,
  GoalType,
  PlanInput,
  ProductAnalysis,
} from "./types";
import type { Platform } from "../options";

/** Scoring weights — configurable design assumptions, not industry benchmarks. */
export const CHANNEL_WEIGHTS = {
  goal: 0.3,
  audience: 0.25,
  budget: 0.2,
  time: 0.15,
  execution: 0.1,
} as const;

/** Minimum weighted score (0–100) for a channel to be selected. */
export const SELECTION_THRESHOLD = 55;

interface ChannelDef {
  id: ChannelId;
  label: string;
  kind: "paid" | "organic" | "owned";
  platform?: Platform;
  goals: Record<GoalType, number>; // 0..10
  b2b: number;
  b2c: number;
  speed: number; // 0..10 how quickly results appear
  effort: number; // 0..10 workload
  video?: boolean;
  keywords: RegExp;
}

const g = (awareness: number, engagement: number, traffic: number, leads: number, sales: number) => ({
  awareness,
  engagement,
  traffic,
  leads,
  sales,
});

export const CHANNELS: ChannelDef[] = [
  { id: "seo", label: "تحسين محركات البحث (SEO)", kind: "organic", goals: g(5, 2, 9, 7, 7), b2b: 8, b2c: 8, speed: 2, effort: 6, keywords: /seo|محركات|جوجل|قوقل|google|بحث/i },
  { id: "local_seo", label: "الظهور المحلي (Google Business Profile)", kind: "organic", goals: g(7, 4, 5, 8, 8), b2b: 4, b2c: 8, speed: 6, effort: 3, keywords: /خرائط|maps|محلي|business profile/i },
  { id: "google_ads", label: "إعلانات Google", kind: "paid", goals: g(4, 1, 9, 9, 10), b2b: 8, b2c: 8, speed: 9, effort: 5, keywords: /google ads|إعلانات جوجل|اعلانات قوقل|adwords/i },
  { id: "meta_ads", label: "إعلانات Meta (Instagram/Facebook)", kind: "paid", goals: g(9, 6, 7, 8, 8), b2b: 4, b2c: 9, speed: 9, effort: 5, keywords: /meta ads|إعلانات (انستقرام|فيسبوك|ميتا)/i },
  { id: "retargeting", label: "إعادة الاستهداف (Retargeting)", kind: "paid", goals: g(3, 3, 5, 8, 9), b2b: 7, b2c: 8, speed: 8, effort: 3, keywords: /retarget|إعادة استهداف/i },
  { id: "instagram", label: "Instagram", kind: "organic", platform: "instagram", goals: g(8, 9, 5, 5, 6), b2b: 4, b2c: 9, speed: 5, effort: 6, keywords: /instagram|انستقرام|إنستغرام|انستغرام|انستا/i },
  { id: "facebook", label: "Facebook", kind: "organic", platform: "facebook", goals: g(7, 7, 5, 6, 5), b2b: 5, b2c: 8, speed: 5, effort: 4, keywords: /facebook|فيسبوك|فيس بوك/i },
  { id: "tiktok", label: "TikTok", kind: "organic", platform: "tiktok", goals: g(10, 9, 4, 4, 5), b2b: 2, b2c: 9, speed: 6, effort: 8, video: true, keywords: /tiktok|تيك توك|تيكتوك/i },
  { id: "x", label: "X", kind: "organic", platform: "x", goals: g(6, 7, 4, 3, 2), b2b: 6, b2c: 6, speed: 5, effort: 4, keywords: /twitter|تويتر|\bx\b|إكس/i },
  { id: "linkedin", label: "LinkedIn", kind: "organic", platform: "linkedin", goals: g(6, 6, 5, 9, 5), b2b: 10, b2c: 3, speed: 4, effort: 5, keywords: /linkedin|لينكد/i },
  { id: "youtube", label: "YouTube", kind: "organic", platform: "youtube", goals: g(8, 6, 5, 5, 4), b2b: 6, b2c: 7, speed: 3, effort: 9, video: true, keywords: /youtube|يوتيوب/i },
  { id: "snapchat", label: "Snapchat", kind: "organic", platform: "snapchat", goals: g(8, 6, 3, 3, 5), b2b: 1, b2c: 8, speed: 5, effort: 6, video: true, keywords: /snap|سناب/i },
  { id: "pinterest", label: "Pinterest", kind: "organic", platform: "pinterest", goals: g(6, 4, 7, 3, 5), b2b: 2, b2c: 6, speed: 3, effort: 5, keywords: /pinterest|بنترست/i },
  { id: "email", label: "التسويق عبر البريد الإلكتروني", kind: "owned", goals: g(1, 5, 6, 7, 8), b2b: 9, b2c: 7, speed: 7, effort: 3, keywords: /email|بريد|ايميل|إيميل/i },
  { id: "content", label: "التسويق بالمحتوى", kind: "organic", goals: g(6, 5, 8, 7, 5), b2b: 9, b2c: 6, speed: 3, effort: 6, keywords: /محتوى|مدونة|مقالات|blog|content/i },
  { id: "whatsapp", label: "واتساب للأعمال", kind: "owned", goals: g(2, 6, 2, 8, 8), b2b: 5, b2c: 8, speed: 8, effort: 3, keywords: /whatsapp|واتساب|واتس/i },
];

const clamp = (n: number, lo = 0, hi = 10) => Math.max(lo, Math.min(hi, n));
const LOCAL_ACTIVITIES = new Set(["local", "healthcare", "hospitality", "realestate"]);

export function executionCapacity(input: PlanInput): number {
  const { executor, teamSize } = input.budget;
  if (executor === "agency") return 9;
  if (executor === "team") return (teamSize ?? 2) >= 3 ? 8 : 7;
  return (teamSize ?? 1) > 1 ? 5 : 4;
}

function eligibility(ch: ChannelDef, input: PlanInput, tier: BudgetTier): string | null {
  const b = input.business;
  const plats = input.current.platforms;
  if (ch.platform && !plats.includes(ch.platform)) return "غير ضمن المنصات التي اخترتها";
  switch (ch.id) {
    case "seo":
      return b.hasWebsite ? null : "يتطلب موقعًا إلكترونيًا — أُدرج إنشاء الموقع كمتطلب لاحق";
    case "local_seo":
      return LOCAL_ACTIVITIES.has(b.activity) || (b.model === "B2C" && ["services", "education"].includes(b.activity))
        ? null
        : "النشاط لا يعتمد على البحث المحلي";
    case "google_ads":
      if (tier === "zero") return "لا توجد ميزانية إعلانية";
      return b.hasWebsite ? null : "يتطلب موقعًا أو صفحة هبوط لاستقبال الزيارات";
    case "meta_ads":
      if (tier === "zero") return "لا توجد ميزانية إعلانية";
      return plats.includes("instagram") || plats.includes("facebook")
        ? null
        : "يتطلب حسابًا نشطًا على Instagram أو Facebook";
    case "retargeting":
      if (tier === "zero") return "لا توجد ميزانية إعلانية";
      if (tier === "low") return "الميزانية المحدودة تُركّز على قناة مدفوعة رئيسية واحدة";
      return b.hasWebsite || plats.includes("instagram") || plats.includes("facebook")
        ? null
        : "لا يوجد جمهور قابل لإعادة الاستهداف (موقع أو حسابات Meta)";
    case "email":
      return input.current.emailList || input.current.customerDb || (b.hasWebsite && b.model === "B2B")
        ? null
        : "لا توجد قائمة بريدية أو قاعدة عملاء حاليًا";
    case "whatsapp":
      return ["local", "services", "hospitality", "healthcare", "realestate", "ecommerce"].includes(b.activity) &&
        b.model === "B2C"
        ? null
        : "غير ذي صلة بنموذج العمل الحالي";
    default:
      return null;
  }
}

function factorScores(
  ch: ChannelDef,
  input: PlanInput,
  goals: GoalType[],
  tier: BudgetTier,
): ChannelFactorScores {
  const b = input.business;
  const a = input.audience;
  // Goal alignment: average channel strength across the plan's goals.
  const goal = goals.reduce((s, gt) => s + ch.goals[gt], 0) / Math.max(1, goals.length);

  // Audience fit: model base + age, activity and "best channels" adjustments.
  let audience = b.model === "B2B" ? ch.b2b : ch.b2c;
  if (a.ageMax !== null && a.ageMax <= 30) {
    if (["tiktok", "snapchat", "instagram"].includes(ch.id)) audience += 1;
    if (["facebook", "linkedin"].includes(ch.id) && b.model === "B2C") audience -= 1;
  }
  if (a.ageMin !== null && a.ageMin >= 35) {
    if (ch.id === "facebook") audience += 1;
    if (["tiktok", "snapchat"].includes(ch.id)) audience -= 2;
  }
  const act = b.activity;
  if (act === "ecommerce" && ["meta_ads", "retargeting", "email", "pinterest"].includes(ch.id)) audience += 1;
  if ((act === "saas" || act === "technology") && ["content", "google_ads"].includes(ch.id)) audience += 1;
  if ((act === "saas" || act === "technology" || act === "manufacturing") && ch.id === "linkedin" && b.model === "B2B")
    audience += 1;
  if (LOCAL_ACTIVITIES.has(act) && ch.id === "local_seo") audience += 2;
  if (LOCAL_ACTIVITIES.has(act) && ch.id === "whatsapp") audience += 1;
  if (act === "education" && ["youtube", "content"].includes(ch.id)) audience += 1;
  if (act === "realestate" && ["meta_ads", "youtube"].includes(ch.id)) audience += 1;
  if (input.current.bestChannels && ch.keywords.test(input.current.bestChannels)) audience += 1;
  audience = clamp(audience);

  // Budget suitability.
  let budget: number;
  if (ch.kind === "paid") budget = tier === "low" ? 5 : tier === "medium" ? 8 : tier === "high" ? 10 : 0;
  else if (ch.id === "email") budget = input.current.emailList ? 9 : 6;
  else budget = tier === "zero" ? (ch.effort >= 8 ? 6 : 9) : 8;

  // Time to results relative to plan duration.
  const m = input.budget.months;
  const time = clamp(m <= 3 ? ch.speed : m <= 6 ? 0.6 * ch.speed + 4 : 0.3 * ch.speed + 7);

  // Execution capability vs channel effort.
  const cap = executionCapacity(input);
  let execution = 10 - Math.max(0, ch.effort - cap) * 2;
  if (ch.video && !input.budget.productionCapabilities && input.budget.executor === "owner") execution -= 2;
  execution = clamp(execution, 1);

  return { goal, audience, budget, time, execution };
}

export function weightedScore(f: ChannelFactorScores): number {
  const w = CHANNEL_WEIGHTS;
  const s = f.goal * w.goal + f.audience * w.audience + f.budget * w.budget + f.time * w.time + f.execution * w.execution;
  return Math.round(s * 10 * 10) / 10; // 0..100 with one decimal
}

export function scoreChannels(input: PlanInput, goals: GoalType[], tier: BudgetTier): ChannelScore[] {
  return CHANNELS.map((ch) => {
    const reason = eligibility(ch, input, tier);
    const factors = factorScores(ch, input, goals, tier);
    return {
      id: ch.id,
      label: ch.label,
      kind: ch.kind,
      eligible: reason === null,
      ineligibleReason: reason,
      factors,
      score: reason === null ? weightedScore(factors) : 0,
      selected: false,
    };
  }).sort((a, b) => b.score - a.score);
}

const PAID_CAP: Record<BudgetTier, number> = { zero: 0, low: 1, medium: 2, high: 3 };

export function selectChannels(input: PlanInput, scores: ChannelScore[], tier: BudgetTier): ChannelScore[] {
  const cap = input.budget.executor === "agency" ? 8 : input.budget.executor === "team" ? 6 : 4;
  const eligible = scores.filter((s) => s.eligible);
  const selected: ChannelScore[] = [];
  let paid = 0;
  const hasSocial = () => selected.some((s) => CHANNELS.find((c) => c.id === s.id)?.platform);
  for (const s of eligible) {
    if (selected.length >= cap) break;
    if (s.score < SELECTION_THRESHOLD) continue;
    if (s.kind === "paid") {
      if (paid >= PAID_CAP[tier]) continue;
      if (s.id === "retargeting" && !selected.some((x) => x.id === "meta_ads" || x.id === "google_ads")) continue;
      paid += 1;
    }
    selected.push(s);
  }
  // Guarantee at least one of the user's social platforms and at least two channels.
  if (!hasSocial()) {
    const social = eligible.find((s) => CHANNELS.find((c) => c.id === s.id)?.platform && !selected.includes(s));
    if (social) {
      if (selected.length >= cap) selected.pop();
      selected.push(social);
    }
  }
  for (const s of eligible) {
    if (selected.length >= 2) break;
    if (!selected.includes(s) && s.kind !== "paid") selected.push(s);
  }
  const ids = new Set(selected.map((s) => s.id));
  return scores.map((s) => ({ ...s, selected: ids.has(s.id) }));
}

// ---------- Recommendation details ----------

interface Ctx {
  input: PlanInput;
  goals: GoalType[];
  products: ProductAnalysis[];
  postsPerWeek: Partial<Record<Platform, number>>;
}

function topProduct(ctx: Ctx): string {
  const p = [...ctx.products].sort((a, b) => a.rank - b.rank)[0];
  return p?.name ?? "العرض الرئيسي";
}

function details(id: ChannelId, ctx: Ctx) {
  const { input } = ctx;
  const P = topProduct(ctx);
  const problem = input.audience.problem;
  const markets = input.business.markets.join("، ");
  const posts = (p: Platform) => ctx.postsPerWeek[p] ?? 2;
  const b2b = input.business.model === "B2B";
  const map: Record<ChannelId, { objective: string; tactics: string[]; resources: string[]; kpis: string[]; frequency: string }> = {
    seo: {
      objective: "زيادة الزيارات العضوية من الباحثين عن الحل",
      tactics: [
        `بحث الكلمات المفتاحية المرتبطة بـ«${problem}» و«${P}» في ${markets}`,
        "تحسين عناوين الصفحات والوصف والسرعة والروابط الداخلية",
        "إنشاء صفحات خدمات/منتجات مستقلة بمحتوى واضح",
        "نشر مقالات تجيب عن أسئلة العملاء الفعلية",
      ],
      resources: ["Google Search Console", "كاتب محتوى", "صلاحية تعديل الموقع"],
      kpis: ["الزيارات العضوية", "ترتيب الكلمات المستهدفة", "التحويلات من البحث العضوي"],
      frequency: executionCapacity(input) >= 7 ? "4 مقالات شهريًا + مراجعة تقنية شهرية" : "مقالتان شهريًا + مراجعة تقنية شهرية",
    },
    local_seo: {
      objective: "الظهور في نتائج البحث والخرائط المحلية",
      tactics: [
        "إنشاء/توثيق Google Business Profile واستكمال كل البيانات",
        "رفع صور حقيقية أسبوعيًا ونشر تحديثات وعروض",
        "طلب تقييمات من العملاء الحقيقيين بعد الخدمة والرد على جميع التقييمات",
        "توحيد الاسم والعنوان والهاتف في جميع الأدلة",
      ],
      resources: ["هاتف بكاميرا جيدة", "وقت للرد على التقييمات"],
      kpis: ["مرات الظهور في الخرائط", "طلبات الاتجاهات والاتصالات", "عدد التقييمات ومتوسطها"],
      frequency: "تحديث أسبوعي + رد يومي على التقييمات",
    },
    google_ads: {
      objective: b2b ? "توليد عملاء محتملين ذوي نية عالية" : "مبيعات مباشرة من الباحثين بنية شراء",
      tactics: [
        `حملة بحث على كلمات نية الشراء لـ«${P}»`,
        "استبعاد الكلمات غير ذات الصلة أسبوعيًا",
        "صفحة هبوط مخصصة لكل مجموعة إعلانية",
        "تفعيل تتبع التحويلات قبل الإطلاق",
      ],
      resources: ["حساب Google Ads", "تتبع التحويلات", "صفحة هبوط"],
      kpis: ["تكلفة التحويل (CPA)", "معدل النقر (CTR)", "التحويلات", "ROAS"],
      frequency: "مراجعة يومية خلال أول أسبوعين ثم مرتين أسبوعيًا",
    },
    meta_ads: {
      objective: ctx.goals.includes("sales") ? "مبيعات وتحويلات من جمهور مهتم" : "الوصول والتفاعل وجمع العملاء المحتملين",
      tactics: [
        `اختبار 3 زوايا إبداعية لـ«${P}»: المشكلة، الفائدة، الدليل`,
        "استهداف واسع مع إشارات اهتمام مبنية على المدخلات",
        "إيقاف الإعلانات الضعيفة بعد جمع بيانات كافية وتوجيه الميزانية للأفضل",
        "تفعيل Meta Pixel / Conversions API",
      ],
      resources: ["مدير الإعلانات", "تصاميم وفيديوهات قصيرة", "Meta Pixel"],
      kpis: ["تكلفة النتيجة", "معدل النقر", "التحويلات", "ROAS"],
      frequency: "مراجعة كل يومين وتحديث الإبداعات كل 2–3 أسابيع",
    },
    retargeting: {
      objective: "استعادة المهتمين الذين لم يكملوا الشراء",
      tactics: [
        "جماهير مخصصة: زوار الموقع، المتفاعلون، مشاهدو الفيديو",
        "رسائل تعالج الاعتراضات وتعرض ضمانات أو مزايا واضحة",
        "تحديد سقف لتكرار الظهور لتجنب إزعاج الجمهور",
      ],
      resources: ["Pixel/Tag مفعّل", "جماهير مخصصة"],
      kpis: ["معدل التحويل من إعادة الاستهداف", "تكلفة التحويل", "تكرار الظهور"],
      frequency: "مراجعة أسبوعية",
    },
    instagram: {
      objective: "بناء الوعي والتفاعل وتحويل المتابعين لعملاء",
      tactics: [
        `Reels قصيرة توضح كيف يحل «${P}» مشكلة «${problem}»`,
        "Carousel تعليمي يجيب عن الأسئلة الشائعة",
        "Stories يومية بالاستطلاعات والأسئلة وخلف الكواليس",
        "Highlights للأسعار وطريقة الطلب والتقييمات الحقيقية",
      ],
      resources: ["هاتف للتصوير", "أداة تصميم", "تقويم محتوى"],
      kpis: ["الوصول", "معدل التفاعل", "زيارات الملف والرابط", "الرسائل"],
      frequency: `${posts("instagram")} منشورات أسبوعيًا + قصص يومية`,
    },
    facebook: {
      objective: "الوصول لشرائح أوسع وبناء مجتمع",
      tactics: ["إعادة توظيف محتوى الفيديو والصور", "المشاركة في المجموعات ذات الصلة دون إزعاج", "الرد السريع على الرسائل"],
      resources: ["صفحة أعمال", "Meta Business Suite للجدولة"],
      kpis: ["الوصول", "التفاعل", "الرسائل"],
      frequency: `${posts("facebook")} منشورات أسبوعيًا`,
    },
    tiktok: {
      objective: "انتشار واسع ووعي سريع بالعلامة",
      tactics: [
        "فيديوهات قصيرة بخطاف قوي في أول 3 ثوانٍ",
        `محتوى «قبل/بعد» أو تجربة استخدام لـ«${P}»`,
        "الاستفادة من الأصوات والاتجاهات المناسبة لهوية العلامة",
      ],
      resources: ["هاتف وإضاءة بسيطة", "تطبيق مونتاج"],
      kpis: ["المشاهدات", "متوسط مدة المشاهدة", "المتابعون الجدد", "زيارات الرابط"],
      frequency: `${posts("tiktok")} فيديوهات أسبوعيًا`,
    },
    x: {
      objective: "الحضور في النقاشات وبناء المصداقية",
      tactics: ["سلاسل تغريدات تعليمية", "المشاركة في الوسوم ذات الصلة", "الرد على استفسارات العملاء علنًا"],
      resources: ["حساب موثّق المعلومات", "أداة جدولة"],
      kpis: ["مرات الظهور", "التفاعل", "النقرات"],
      frequency: `${posts("x")} منشورات أسبوعيًا`,
    },
    linkedin: {
      objective: "بناء المصداقية وتوليد عملاء محتملين من الشركات",
      tactics: [
        "منشورات ريادة فكرية من حساب المؤسس/المدير",
        `محتوى يوضّح أثر حل مشكلة «${problem}» على أعمال العميل`,
        "صفحة شركة محدّثة + تواصل مباشر مدروس مع صناع القرار",
        "مستندات Carousel قابلة للحفظ والمشاركة",
      ],
      resources: ["حساب شخصي نشط", "صفحة شركة", "قائمة عملاء مستهدفين"],
      kpis: ["مرات الظهور", "معدل التفاعل", "طلبات التواصل", "العملاء المحتملون"],
      frequency: `${posts("linkedin")} منشورات أسبوعيًا`,
    },
    youtube: {
      objective: "محتوى تعليمي طويل الأمد يبني الثقة",
      tactics: ["فيديوهات شرح وإجابة أسئلة", "Shorts مقتطعة من الفيديوهات الطويلة", "عناوين وصور مصغرة محسّنة للبحث"],
      resources: ["تصوير ومونتاج", "مخطط حلقات"],
      kpis: ["المشاهدات", "مدة المشاهدة", "المشتركون"],
      frequency: `${posts("youtube")} فيديو أسبوعيًا`,
    },
    snapchat: {
      objective: "الوصول للجمهور الشاب بمحتوى يومي",
      tactics: ["قصص يومية خلف الكواليس", "عروض حصرية لمتابعي سناب"],
      resources: ["هاتف للتصوير"],
      kpis: ["المشاهدات", "معدل الإكمال"],
      frequency: `${posts("snapchat")} قصص أسبوعيًا`,
    },
    pinterest: {
      objective: "زيارات من الباحثين عن الإلهام",
      tactics: ["لوحات حسب الفئات", "Pins بصور عمودية ووصف بالكلمات المفتاحية"],
      resources: ["صور عالية الجودة"],
      kpis: ["مرات الظهور", "النقرات للموقع"],
      frequency: `${posts("pinterest")} Pins أسبوعيًا`,
    },
    email: {
      objective: "رعاية العملاء المحتملين وتكرار الشراء",
      tactics: ["سلسلة ترحيب من 3 رسائل", "نشرة شهرية بالقيمة والعروض", "رسائل استعادة للعملاء غير النشطين"],
      resources: ["أداة بريد (بعضها بخطط مجانية محدودة)", "نموذج اشتراك"],
      kpis: ["معدل الفتح", "معدل النقر", "التحويلات من البريد"],
      frequency: "رسالة كل أسبوعين",
    },
    content: {
      objective: "تعليم الجمهور وبناء الثقة والظهور",
      tactics: [
        `دليل عملي حول «${problem}»`,
        "إعادة توظيف كل قطعة محتوى لعدة منصات",
        b2b ? "دراسات حالة (بعد الحصول على موافقة عملاء حقيقيين)" : "محتوى مقارنات ونصائح استخدام",
      ],
      resources: ["كاتب محتوى", "مكتبة أفكار"],
      kpis: ["الزيارات", "الحفظ والمشاركة", "التسجيلات"],
      frequency: "قطعة محتوى رئيسية أسبوعيًا",
    },
    whatsapp: {
      objective: "تسريع الرد وإتمام الطلبات",
      tactics: ["كتالوج المنتجات/الخدمات", "ردود سريعة جاهزة", "تصنيف المحادثات حسب المرحلة"],
      resources: ["تطبيق WhatsApp Business"],
      kpis: ["زمن الرد", "المحادثات المحوّلة لطلبات"],
      frequency: "متابعة يومية",
    },
  };
  return map[id];
}

function reasonText(s: ChannelScore, input: PlanInput, goals: GoalType[]): string {
  const f = s.factors;
  const parts: string[] = [];
  if (f.goal >= 7) parts.push(`تتوافق بقوة مع أهداف ${goals.map((x) => GOAL_LABEL[x]).join(" و")}`);
  else if (f.goal >= 5) parts.push("تدعم الأهداف المحددة بدرجة جيدة");
  if (f.audience >= 8) parts.push(`مناسبة جدًا لجمهور ${input.business.model}`);
  if (s.kind !== "paid" && input.budget.amount === 0) parts.push("لا تتطلب إنفاقًا إعلانيًا");
  if (f.time >= 7)
    parts.push(input.budget.months <= 3 ? "تُظهر نتائج سريعة نسبيًا ضمن مدة الخطة" : "تبني نتائج تراكمية خلال مدة الخطة");
  if (f.execution >= 8) parts.push(`تتلاءم مع قدرة التنفيذ (${input.budget.executorLabel})`);
  const best = CHANNELS.find((c) => c.id === s.id);
  if (best && input.current.bestChannels && best.keywords.test(input.current.bestChannels))
    parts.push("ذكرتها ضمن القنوات الأفضل أداءً لديك");
  return `الدرجة ${s.score}/100. ${parts.length ? parts.join("؛ ") + "." : "أفضل الخيارات المتاحة ضمن القيود الحالية."}`;
}

export function buildRecommendations(
  input: PlanInput,
  scores: ChannelScore[],
  goals: GoalType[],
  products: ProductAnalysis[],
  postsPerWeek: Partial<Record<Platform, number>>,
): ChannelRecommendation[] {
  const ctx: Ctx = { input, goals, products, postsPerWeek };
  return scores
    .filter((s) => s.selected)
    .map((s) => {
      const d = details(s.id, ctx);
      let prerequisite: string | null = null;
      if (s.kind === "paid" && input.current.analytics.length === 0)
        prerequisite = "تفعيل أدوات التتبع (Pixel / تتبع التحويلات) قبل إطلاق الإنفاق";
      if (s.id === "local_seo" && !input.business.hasWebsite) prerequisite = null;
      return {
        id: s.id,
        label: s.label,
        kind: s.kind,
        score: s.score,
        priority: s.score >= 75 ? "عالية" : s.score >= 62 ? "متوسطة" : "منخفضة",
        reason: reasonText(s, input, goals),
        ...d,
        prerequisite,
      } satisfies ChannelRecommendation;
    });
}

export function channelIsSocial(id: ChannelId): Platform | null {
  return CHANNELS.find((c) => c.id === id)?.platform ?? null;
}
