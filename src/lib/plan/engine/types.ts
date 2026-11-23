import type {
  Activity,
  Advantage,
  AnalyticsTool,
  BudgetPeriod,
  BusinessModel,
  Cms,
  ConversionDefinition,
  Executor,
  Gender,
  MetricType,
  Platform,
  PriceCompare,
  Priority,
  PurchasingPower,
  Stage,
} from "../options";

// ---------- Normalized input ----------

export interface TargetInput {
  metric: MetricType;
  label: string;
  current: number | null;
  target: number | null;
  unit: string;
  deadline: string | null;
}

export interface CompetitorInput {
  name: string;
  website: string | null;
  price: PriceCompare;
  strengths: string[];
  weaknesses: string[];
  topProducts: string | null;
  advantage: Advantage;
  advantageLabel: string;
}

export interface ProductInput {
  name: string;
  price: number | null;
  cost: number | null;
  margin: number | null;
  seasonality: string | null;
  priority: Priority;
}

export interface CurrencyInfo {
  code: string;
  label: string;
}

export interface PlanInput {
  business: {
    name: string;
    activity: Activity;
    activityLabel: string;
    markets: string[];
    website: string | null;
    hasWebsite: boolean;
    stage: Stage;
    stageLabel: string;
    model: BusinessModel;
  };
  objectives: {
    description: string;
    measurable: string | null;
    baseline: string | null;
    deadline: string | null;
    durationMonths: number | null;
    targets: TargetInput[];
  };
  audience: {
    ageMin: number | null;
    ageMax: number | null;
    locations: string | null;
    gender: Gender;
    interests: string[];
    purchasingPower: PurchasingPower;
    purchasingPowerLabel: string;
    problem: string;
    buyReason: string | null;
    decisionProcess: string | null;
  };
  competition: {
    competitors: CompetitorInput[];
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  budget: {
    amount: number;
    currency: CurrencyInfo;
    period: BudgetPeriod;
    months: number;
    startDate: string; // YYYY-MM-DD
    executor: Executor;
    executorLabel: string;
    teamSize: number | null;
    internalCapabilities: string | null;
    productionCapabilities: string | null;
    existingAssets: string | null;
  };
  current: {
    seo: "yes" | "no" | "unsure";
    googleAds: boolean;
    metaAds: boolean;
    cms: Cms;
    analytics: AnalyticsTool[];
    visitors: number | null;
    orders: number | null;
    leads: number | null;
    revenue: number | null;
    conversionDefinition: ConversionDefinition;
    conversionRateManual: number | null;
    aovManual: number | null;
    emailList: boolean;
    emailListSize: number | null;
    customerDb: boolean;
    bestChannels: string | null;
    platforms: Platform[];
    otherPlatform: string | null;
  };
  products: ProductInput[];
}

// ---------- Plan output ----------

export type GoalType = "awareness" | "engagement" | "traffic" | "leads" | "sales";
export type BudgetTier = "zero" | "low" | "medium" | "high";
export type ValueSource = "historical" | "manual" | "calculated" | "target" | "assumption" | "missing";

export interface MetricValue {
  label: string;
  value: number | null;
  display: string;
  source: ValueSource;
  formula: string;
  note: string | null;
}

export interface ProductAnalysis extends ProductInput {
  contribution: number | null;
  calcMargin: number | null;
  effectiveMargin: number | null;
  marginSource: ValueSource;
  breakEvenRoas: number | null;
  warning: string | null;
  campaignScore: number;
  rank: number;
}

export interface Diagnosis {
  classification: string;
  overview: string[];
  challenges: string[];
  budgetTier: BudgetTier;
  budgetTierNote: string;
  hasHistory: boolean;
}

export interface SmartCheck {
  key: "S" | "M" | "A" | "R" | "T";
  label: string;
  ok: boolean;
  note: string;
}

export interface ObjectiveRow {
  kpi: string;
  baseline: string;
  target: string;
  unit: string;
  deadline: string;
  change: string;
  measurement: string;
  missing: string[];
}

export interface ObjectivesResult {
  mainGoal: string;
  measurable: string;
  baseline: string;
  deadline: string;
  smart: SmartCheck[];
  missing: string[];
  rows: ObjectiveRow[];
  goalTypes: GoalType[];
  goalTypesInferred: boolean;
}

export interface Tagged {
  text: string;
  source: "user" | "inference";
}

export interface AudienceSegment {
  name: string;
  description: string;
  assumption: boolean;
}

export interface AudienceResult {
  summary: string;
  segments: AudienceSegment[];
  needs: Tagged[];
  motivations: Tagged[];
  barriers: Tagged[];
  decision: Tagged[];
  messaging: Tagged[];
  primarySegmentName: string;
}

export interface SwotResult {
  strengths: Tagged[];
  weaknesses: Tagged[];
  opportunities: Tagged[];
  threats: Tagged[];
  implications: { title: string; text: string }[];
}

export type ChannelId =
  | "seo"
  | "local_seo"
  | "google_ads"
  | "meta_ads"
  | "retargeting"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "x"
  | "linkedin"
  | "youtube"
  | "snapchat"
  | "pinterest"
  | "email"
  | "content"
  | "whatsapp";

export interface ChannelFactorScores {
  goal: number;
  audience: number;
  budget: number;
  time: number;
  execution: number;
}

export interface ChannelScore {
  id: ChannelId;
  label: string;
  kind: "paid" | "organic" | "owned";
  eligible: boolean;
  ineligibleReason: string | null;
  factors: ChannelFactorScores;
  score: number; // 0..100
  selected: boolean;
}

export interface ChannelRecommendation {
  id: ChannelId;
  label: string;
  kind: "paid" | "organic" | "owned";
  score: number;
  priority: "عالية" | "متوسطة" | "منخفضة";
  reason: string;
  objective: string;
  tactics: string[];
  resources: string[];
  kpis: string[];
  frequency: string;
  prerequisite: string | null;
}

export type BudgetCategoryId =
  | "media_google"
  | "media_meta"
  | "media_retargeting"
  | "seo_content"
  | "local"
  | "social_production"
  | "creative"
  | "email"
  | "analytics"
  | "testing";

export interface BudgetCategory {
  id: BudgetCategoryId;
  label: string;
  kind: "media" | "execution" | "tools";
  totalMinor: number;
  percentBp: number; // basis points of total (sum = 10000 when total > 0)
  monthlyMinor: number[]; // per plan month
  rationale: string;
}

export interface BudgetResult {
  currency: CurrencyInfo;
  period: BudgetPeriod;
  months: number;
  inputAmountMinor: number;
  totalMinor: number;
  monthlyAverageMinor: number;
  monthTotalsMinor: number[];
  categories: BudgetCategory[];
  mediaMinor: number;
  executionMinor: number;
  toolsMinor: number;
  isZero: boolean;
  notes: string[];
  zeroCostActions: { action: string; costNote: string }[];
}

export interface Campaign {
  id: string;
  name: string;
  product: string;
  objective: string;
  channel: string;
  channelId: ChannelId | null;
  audience: string;
  message: string;
  cta: string;
  budgetMinor: number;
  isPaid: boolean;
  startMonth: number; // 1-based
  endMonth: number;
  periodNote: string | null;
  kpi: string;
  responsible: string;
}

export interface ContentPillar {
  id: string;
  label: string;
  description: string;
  goal: string;
}

export interface ContentEntry {
  week: number;
  date: string;
  dayName: string;
  platform: string;
  pillar: string;
  format: string;
  topic: string;
  hook: string;
  description: string;
  cta: string;
  objective: string;
  audience: string;
  responsible: string;
  kpi: string;
}

export interface MonthlyContentRow {
  month: number;
  monthLabel: string;
  week: number;
  theme: string;
  pillar: string;
  topic: string;
  hook: string;
  formats: string;
  cta: string;
  objective: string;
}

export interface ContentPlan {
  platforms: { platform: string; postsPerWeek: number; formats: string[] }[];
  totalPostsPerWeek: number;
  capacityNote: string;
  pillars: ContentPillar[];
  monthThemes: { month: number; label: string; theme: string }[];
  firstMonth: ContentEntry[];
  laterMonths: MonthlyContentRow[];
}

export interface ResponsibilityRow {
  activity: string;
  responsible: string;
  support: string;
  deliverable: string;
  period: string;
  kpi: string;
}

export interface ScheduleRow {
  period: string;
  phase: string;
  activities: string;
  responsible: string;
  output: string;
}

export interface KpiRow {
  kpi: string;
  tool: string;
  baseline: string;
  target: string;
  frequency: string;
  type: string;
}

export interface RiskRow {
  risk: string;
  cause: string;
  action: string;
}

export interface MarketingPlan {
  id: string;
  generatedAt: string; // ISO
  generatedDateLabel: string;
  input: PlanInput;
  period: { start: string; end: string; months: number; label: string };
  diagnosis: Diagnosis;
  executiveSummary: string[];
  objectives: ObjectivesResult;
  audience: AudienceResult;
  competitors: CompetitorInput[];
  swot: SwotResult;
  channels: ChannelRecommendation[];
  channelScores: ChannelScore[];
  strategy: { positioning: string; pillars: { title: string; text: string }[]; funnel: { stage: string; goal: string; channels: string; message: string }[] };
  campaigns: Campaign[];
  schedule: ScheduleRow[];
  kpis: KpiRow[];
  metrics: MetricValue[];
  productAnalysis: ProductAnalysis[];
  risks: RiskRow[];
  priorities: string[];
  content: ContentPlan;
  budget: BudgetResult;
  responsibilities: ResponsibilityRow[];
  roles: string[];
  warnings: string[];
  assumptions: string[];
}
