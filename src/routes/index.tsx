import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FormProvider, useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Download, FileText, Loader2, Printer, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { defaultFormValues, planFormSchema, type PlanFormValues } from "@/lib/plan/schema";
import { buildMarketingPlan } from "@/lib/plan/engine";
import type { MarketingPlan } from "@/lib/plan/engine/types";
import { formatMoney, formatPercentBp } from "@/lib/plan/engine/money";
import { downloadBlob, generatePdf, pdfFilename } from "@/lib/pdf/pdfGenerator";
import { ReportPages } from "@/components/report/ReportPages";
import { AudienceSection, BudgetSection, BusinessSection, CompetitionSection, ConversionHelper, CurrentSection, ObjectivesSection, ProductsSection } from "@/components/plan/Sections";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SID Marketing Plan Generator — خطة تسويق رقمي PDF" },
      { name: "description", content: "أدخل بيانات مشروعك واحصل على استراتيجية تسويق وخطة محتوى وميزانية تنفيذية بصيغة PDF عربية." },
      { property: "og:title", content: "SID Marketing Plan Generator" },
      { property: "og:description", content: "أنشئ خطة تسويق رقمي احترافية لمشروعك بصيغة PDF." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const DRAFT_KEY = "sid-plan-draft-v1";
type Status = "idle" | "building" | "rendering" | "done" | "error";

function Index() {
  const form = useForm<PlanFormValues>({ resolver: zodResolver(planFormSchema), defaultValues: defaultFormValues(""), mode: "onTouched" });
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [plan, setPlan] = useState<MarketingPlan | null>(null);
  const [result, setResult] = useState<{ blob: Blob; images: string[]; filename: string } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const busy = status === "building" || status === "rendering";

  // Restore draft & default start date after hydration.
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PlanFormValues;
        form.reset({ ...defaultFormValues(today), ...parsed });
        toast.success("تمت استعادة المسودة المحفوظة");
        return;
      }
    } catch { /* ignore broken drafts */ }
    form.setValue("budget.startDate", today);
  }, [form]);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const sub = form.watch((v) => {
      clearTimeout(t);
      t = setTimeout(() => localStorage.setItem(DRAFT_KEY, JSON.stringify(v)), 800);
    });
    return () => { sub.unsubscribe(); clearTimeout(t); };
  }, [form]);

  const onValid = async (values: PlanFormValues) => {
    setStatus("building");
    setResult(null);
    await new Promise((r) => setTimeout(r, 30));
    try {
      setPlan(buildMarketingPlan(values, new Date()));
      setStatus("rendering");
    } catch (e) {
      console.error(e);
      setStatus("error");
      toast.error("تعذّر بناء الخطة. راجع المدخلات وحاول مرة أخرى.");
    }
  };
  const onInvalid = (errors: FieldErrors<PlanFormValues>) => {
    toast.error("يرجى استكمال الحقول المطلوبة المعلّمة باللون الأحمر");
    const first = Object.keys(errors)[0];
    const map: Record<string, string> = { business: "s1", objectives: "s2", audience: "s3", competition: "s4", budget: "s5", current: "s6", products: "s7" };
    if (first && map[first]) document.getElementById(map[first]!)?.scrollIntoView({ behavior: "smooth" });
  };

  const onPagesReady = useCallback((count: number) => {
    if (!plan || !rootRef.current) return;
    setProgress({ done: 0, total: count });
    const root = rootRef.current;
    void (async () => {
      try {
        const { blob, images } = await generatePdf(root, (done, total) => setProgress({ done, total }));
        setResult({ blob, images, filename: pdfFilename(plan.input.business.name, plan.generatedDateLabel) });
        setStatus("done");
        toast.success("تم إنشاء الخطة التسويقية بنجاح");
        setTimeout(() => document.getElementById("result")?.scrollIntoView({ behavior: "smooth" }), 100);
      } catch (e) {
        console.error(e);
        setStatus("error");
        toast.error("تعذّر إنشاء ملف PDF. حاول مرة أخرى.");
      }
    })();
  }, [plan]);

  const reset = () => {
    localStorage.removeItem(DRAFT_KEY);
    form.reset(defaultFormValues(new Date().toISOString().slice(0, 10)));
    setPlan(null); setResult(null); setStatus("idle");
    toast("تمت إعادة تعيين النموذج");
  };

  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 5;

  return (
    <>
      <div className="min-h-screen bg-background print:hidden">
        <header className="bg-hero">
          <div className="mx-auto max-w-6xl px-5 pb-12 pt-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy font-display text-sm font-bold text-navy-foreground">SID</span>
              <span className="font-display font-bold text-navy" dir="ltr">SID Marketing Plan Generator</span>
            </div>
            <div className="mt-12 max-w-3xl">
              <h1 className="text-3xl font-bold leading-tight text-navy sm:text-5xl sm:leading-[1.2]">أنشئ خطة تسويق رقمي احترافية لمشروعك</h1>
              <p className="mt-4 text-lg text-muted-foreground">أدخل بيانات مشروعك واحصل على استراتيجية تسويق وخطة محتوى وميزانية تنفيذية بصيغة PDF</p>
              <div className="mt-6 flex flex-wrap gap-2 text-sm">
                {["الخطة الكاملة", "تقويم المحتوى", "نموذج العميل المثالي", "ميزانية دقيقة", "مصفوفة المسؤوليات"].map((x) => (
                  <span key={x} className="rounded-full border border-border bg-surface px-3 py-1 text-foreground">{x}</span>
                ))}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-5 pb-20">
          <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(onValid, onInvalid)} noValidate className="grid gap-6 lg:grid-cols-[1fr_300px]">
              <div className="space-y-6">
                <BusinessSection />
                <ObjectivesSection />
                <AudienceSection />
                <CompetitionSection />
                <BudgetSection />
                <CurrentSection />
                <ProductsSection />
                <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
                  <Button type="submit" disabled={busy} className="h-12 w-full bg-primary-gradient text-base shadow-elevated">
                    {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} استخراج الخطة التسويقية
                  </Button>
                  {busy && (
                    <div className="mt-4 space-y-2">
                      <Progress value={status === "building" ? 5 : pct} />
                      <p className="text-center text-sm text-muted-foreground">
                        {status === "building" ? "تحليل البيانات وبناء الاستراتيجية…" : progress.total ? `إنشاء ملف PDF — صفحة ${progress.done} من ${progress.total}` : "تنسيق صفحات التقرير…"}
                      </p>
                    </div>
                  )}
                  <p className="mt-3 text-center text-xs text-muted-foreground">تتم المعالجة بالكامل داخل متصفحك — لا تُرسل بياناتك لأي جهة.</p>
                </div>
              </div>
              <aside className="hidden lg:block">
                <div className="sticky top-6 space-y-4">
                  <ConversionHelper />
                  <div className="rounded-2xl border border-border bg-card p-5 text-sm shadow-card">
                    <p className="text-muted-foreground">تُحفظ مسودتك تلقائيًا على هذا الجهاز.</p>
                    <ResetButton onConfirm={reset} />
                  </div>
                </div>
              </aside>
              <div className="lg:hidden"><ResetButton onConfirm={reset} /></div>
            </form>
          </FormProvider>

          {status === "done" && plan && result && <ResultPanel plan={plan} result={result} />}
        </main>
      </div>
      {plan && (status === "rendering" || status === "done") && (
        <div className="print-root" aria-hidden>
          <ReportPages key={plan.id} ref={rootRef} plan={plan} onReady={onPagesReady} />
        </div>
      )}
    </>
  );
}

function ResetButton({ onConfirm }: { onConfirm: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline" className="mt-3 w-full"><RotateCcw /> إعادة تعيين النموذج</Button>
      </AlertDialogTrigger>
      <AlertDialogContent dir="rtl">
        <AlertDialogHeader>
          <AlertDialogTitle>مسح جميع البيانات؟</AlertDialogTitle>
          <AlertDialogDescription>سيتم حذف كل المدخلات والمسودة المحفوظة. لا يمكن التراجع.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel>إلغاء</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>نعم، امسح</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ResultPanel({ plan, result }: { plan: MarketingPlan; result: { blob: Blob; images: string[]; filename: string } }) {
  const b = plan.budget;
  return (
    <section id="result" className="mt-10 scroll-mt-6 rounded-2xl border border-border bg-card p-6 shadow-elevated sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-navy">خطتك التسويقية جاهزة</h2>
          <p className="mt-1 text-sm text-muted-foreground">{plan.input.business.name} · {plan.period.label} · {result.images.length} صفحة</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => downloadBlob(result.blob, result.filename)} className="bg-primary-gradient"><Download /> تحميل الخطة PDF</Button>
          <Button variant="outline" onClick={() => window.print()}><Printer /> طباعة / حفظ بنص قابل للنسخ</Button>
        </div>
      </div>
      <p className="mt-4 leading-relaxed">{plan.executiveSummary[0]}</p>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <div className="rounded-xl border border-border p-5">
          <h3 className="mb-3 font-bold text-navy">القنوات المختارة</h3>
          <ul className="space-y-2 text-sm">
            {plan.channels.map((c) => (
              <li key={c.id} className="flex justify-between gap-3"><span>{c.label}</span><span className="shrink-0 rounded-full bg-primary-soft px-2 text-accent-foreground">{c.priority} · {c.score}</span></li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-border p-5">
          <h3 className="mb-3 font-bold text-navy">توزيع الميزانية</h3>
          {b.isZero ? <p className="text-sm text-muted-foreground">ميزانية صفرية — خطة عضوية دون إنفاق إعلاني.</p> : (
            <ul className="space-y-2.5 text-sm">
              {b.categories.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <div className="flex justify-between"><span>{c.label}</span><span>{formatPercentBp(c.percentBp)}</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full bg-primary-gradient" style={{ width: `${c.percentBp / 100}%` }} /></div>
                </li>
              ))}
              <li className="flex justify-between border-t border-border pt-2 font-semibold"><span>الإجمالي</span><span>{formatMoney(b.totalMinor, b.currency)}</span></li>
            </ul>
          )}
        </div>
      </div>
      <h3 className="mb-3 mt-8 flex items-center gap-2 font-bold text-navy"><FileText className="h-4 w-4" /> معاينة ملف PDF</h3>
      <div className="max-h-[80vh] overflow-y-auto rounded-xl bg-muted p-4">
        <div className="mx-auto grid max-w-3xl gap-4">
          {result.images.map((src, i) => (
            <img key={i} src={src} alt={`صفحة ${i + 1}`} className="w-full rounded-md shadow-card" loading="lazy" />
          ))}
        </div>
      </div>
    </section>
  );
}
