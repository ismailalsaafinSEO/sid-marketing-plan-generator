import type { AudienceResult, PlanInput, Tagged } from "./types";

const u = (text: string): Tagged => ({ text, source: "user" });
const inf = (text: string): Tagged => ({ text, source: "inference" });

export function ageLabel(min: number | null, max: number | null): string {
  if (min !== null && max !== null) return `${min}–${max} سنة`;
  if (min !== null) return `${min} سنة فأكثر`;
  if (max !== null) return `حتى ${max} سنة`;
  return "عمر غير محدد";
}

const GENDER_TEXT = { male: "ذكور", female: "إناث", all: "الجنسان" } as const;

export function buildAudience(input: PlanInput): AudienceResult {
  const a = input.audience;
  const b = input.business;
  const age = ageLabel(a.ageMin, a.ageMax);
  const loc = a.locations ?? b.markets.join("، ");
  const interests = a.interests.slice(0, 6).join("، ");

  const primaryName =
    b.model === "B2B" ? "صنّاع القرار في الشركات المستهدفة" : `${GENDER_TEXT[a.gender]} (${age}) في ${loc}`;

  const segments: AudienceResult["segments"] = [];
  segments.push({
    name: `الشريحة الأساسية: ${primaryName}`,
    description: [
      b.model === "B2B"
        ? `شركات في ${loc} تواجه: ${a.problem}.`
        : `${GENDER_TEXT[a.gender]} بعمر ${age} في ${loc}، قوة شرائية ${a.purchasingPowerLabel}.`,
      interests ? `الاهتمامات: ${interests}.` : "",
      a.buyReason ? `الدافع الرئيسي للشراء: ${a.buyReason}.` : "",
    ]
      .filter(Boolean)
      .join(" "),
    assumption: false,
  });
  if (b.model === "B2B") {
    segments.push({
      name: "الشريحة المؤثرة: المستخدمون والمرشّحون داخل الشركة",
      description:
        "موظفون أو مدراء أقسام يتأثرون بالمشكلة يوميًا ويرشّحون الحلول لصانع القرار — يحتاجون محتوى عمليًا يسهل مشاركته داخليًا.",
      assumption: true,
    });
  } else {
    segments.push({
      name: "الشريحة الثانوية: الباحثون النشطون عن حل",
      description: `أشخاص من نفس الفئة يبحثون حاليًا عن حل لـ«${a.problem}» ويقارنون الخيارات — أقرب للشراء ويستجيبون للعروض الواضحة وإعادة الاستهداف.`,
      assumption: true,
    });
  }
  if (input.current.customerDb || input.current.emailList) {
    segments.push({
      name: "شريحة العملاء الحاليين",
      description: "عملاء سبق تعاملهم مع المشروع — فرصة لإعادة الشراء والإحالة وطلب التقييمات الحقيقية.",
      assumption: false,
    });
  }

  const needs: Tagged[] = [u(`حل لمشكلة: ${a.problem}`)];
  if (a.purchasingPower === "low") needs.push(inf("خيارات بسعر مناسب أو دفع مرن"));
  if (a.purchasingPower === "high") needs.push(inf("تجربة مميزة وجودة عالية وخدمة شخصية"));
  if (b.model === "B2B") needs.push(inf("دليل واضح على العائد وتقليل المخاطر قبل التعاقد"));

  const motivations: Tagged[] = [];
  if (a.buyReason) motivations.push(u(a.buyReason));
  const advantages = [...new Set(input.competition.competitors.map((c) => c.advantageLabel))];
  if (advantages.length) motivations.push(inf(`عوامل المفاضلة في السوق: ${advantages.join("، ")}`));
  if (motivations.length === 0) motivations.push(inf("لم يُحدد دافع الشراء — يُوصى بسؤال العملاء الأوائل لتأكيده"));

  const barriers: Tagged[] = [];
  if (b.stage === "building" || b.stage === "new") barriers.push(inf("ضعف الثقة بعلامة جديدة غير معروفة"));
  if (input.competition.competitors.some((c) => c.price === "cheaper"))
    barriers.push(inf("مقارنة السعر مع منافسين أرخص"));
  if (a.purchasingPower === "low") barriers.push(inf("حساسية عالية للسعر"));
  if (b.model === "B2B") barriers.push(inf("تعدد المعنيين بقرار الشراء وطول دورة الموافقة"));
  if (!b.hasWebsite) barriers.push(inf("صعوبة الوصول لمعلومات كاملة عن العرض بدون موقع"));
  if (barriers.length === 0) barriers.push(inf("عدم وضوح الفرق بين العرض والبدائل"));

  const decision: Tagged[] = [];
  if (a.decisionProcess) decision.push(u(a.decisionProcess));
  decision.push(
    inf(
      b.model === "B2B"
        ? "مسار مرجّح: إدراك المشكلة ← بحث ومقارنة ← طلب عرض/تجربة ← موافقة داخلية ← تعاقد"
        : "مسار مرجّح: اكتشاف عبر المنصات ← تصفح المراجعات والمحتوى ← مقارنة السعر/القيمة ← شراء",
    ),
  );

  const messaging: Tagged[] = [
    inf(`رسالة المشكلة/الحل: «تخلّص من ${a.problem} مع ${b.name}»`),
  ];
  if (a.buyReason) messaging.push(inf(`رسالة الدافع: التركيز على «${a.buyReason}»`));
  if (input.competition.strengths[0]) messaging.push(inf(`رسالة التميّز: ${input.competition.strengths[0]}`));
  if (b.stage === "building" || b.stage === "new")
    messaging.push(inf("رسالة الثقة: الشفافية في الأسعار والضمانات وطريقة العمل"));

  return {
    summary: `الجمهور المستهدف: ${primaryName}. هذا تحليل أولي مبني على المدخلات فقط، والبنود المعلّمة بـ«استنتاج» تحتاج تحققًا من خلال الحديث مع العملاء.`,
    segments,
    needs,
    motivations,
    barriers,
    decision,
    messaging,
    primarySegmentName: b.model === "B2B" ? "صنّاع القرار" : `${GENDER_TEXT[a.gender]} ${age}`,
  };
}
