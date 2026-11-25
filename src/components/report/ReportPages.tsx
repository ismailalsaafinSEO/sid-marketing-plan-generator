import { forwardRef, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { MarketingPlan } from "@/lib/plan/engine/types";
import { buildUnits } from "./buildUnits";
import { ReportUnit } from "./ReportUnit";
import { paginate, type PlacedUnit } from "./units";

export const PAGE_W = 794;
export const PAGE_H = 1122;
const PAD_X = 56;
const TOP = 92;
const BOTTOM = 70;
const CONTENT_W = PAGE_W - PAD_X * 2;
const CONTENT_H = PAGE_H - TOP - BOTTOM;

function Cover({ plan }: { plan: MarketingPlan }) {
  const b = plan.input.business;
  return (
    <div className="report-page bg-navy-gradient text-navy-foreground" data-report-page>
      <div className="flex h-full flex-col px-16 py-16">
        <div className="text-[13px] font-semibold tracking-normal opacity-80">SID Marketing Plan Generator</div>
        <div className="mt-auto">
          <div className="text-[15px] opacity-80">خطة التسويق الرقمي</div>
          <h1 className="mt-3 font-display text-[40px] font-bold leading-[1.35] break-words">{b.name}</h1>
          <div className="mt-4 text-[14px] opacity-90">{b.activityLabel} · {b.model} · {b.markets.join("، ")}</div>
          <div className="mt-8 inline-block rounded-lg bg-primary-foreground/10 px-5 py-3 text-[13px]">
            فترة الخطة: {plan.period.start} إلى {plan.period.end} ({plan.period.months} {plan.period.months === 1 ? "شهر" : "أشهر"})
          </div>
        </div>
        <div className="mt-auto grid grid-cols-5 gap-2 text-[11px]">
          {["أ · الخطة الكاملة", "ب · خطة المحتوى", "ج · نموذج العميل المثالي", "د · الميزانية", "هـ · المسؤوليات"].map((x) => (
            <div key={x} className="rounded-md border border-primary-foreground/20 px-2 py-2 text-center">{x}</div>
          ))}
        </div>
        <div className="mt-6 flex justify-between text-[11px] opacity-70">
          <span>تاريخ الإنشاء: {plan.generatedDateLabel}</span>
          <span>مبنية على البيانات المُدخلة وقواعد تخطيط موثقة</span>
        </div>
      </div>
    </div>
  );
}

/** Measures every unit, paginates, then renders full-size A4 pages. */
export const ReportPages = forwardRef<HTMLDivElement, { plan: MarketingPlan; onReady: (count: number) => void }>(
  function ReportPages({ plan, onReady }, ref) {
    const units = useMemo(() => buildUnits(plan), [plan]);
    const measureRef = useRef<HTMLDivElement>(null);
    const [pages, setPages] = useState<PlacedUnit[][] | null>(null);

    useLayoutEffect(() => {
      setPages(null);
      let cancelled = false;
      void document.fonts.ready.then(() => {
        if (cancelled || !measureRef.current) return;
        const nodes = Array.from(measureRef.current.children) as HTMLElement[];
        const heights = nodes.map((n) => n.getBoundingClientRect().height);
        setPages(paginate(units, heights, CONTENT_H));
      });
      return () => {
        cancelled = true;
      };
    }, [units]);

    useLayoutEffect(() => {
      if (pages) onReady(pages.length + 1);
    }, [pages, onReady]);

    const total = (pages?.length ?? 0) + 1;
    const name = plan.input.business.name.length > 60 ? plan.input.business.name.slice(0, 58) + "…" : plan.input.business.name;
    return (
      <div ref={ref}>
        {!pages && (
          <div ref={measureRef} className="report-page" style={{ width: CONTENT_W, height: "auto" }}>
            {units.map((u, i) => (
              <div key={i} className="flow-root"><ReportUnit unit={u} /></div>
            ))}
          </div>
        )}
        {pages && (
          <>
            <Cover plan={plan} />
            {pages.map((pg, pi) => (
              <div key={pi} className="report-page" data-report-page>
                <div className="absolute inset-x-14 top-8 flex items-center justify-between border-b border-border pb-2 text-[10px] text-muted-foreground">
                  <span className="font-semibold text-navy">{name}</span>
                  <span>خطة التسويق الرقمي · {plan.generatedDateLabel}</span>
                </div>
                <div className="absolute" style={{ top: TOP, right: PAD_X, width: CONTENT_W, height: CONTENT_H }}>
                  {pg.map((p) => (
                    <div key={`${p.index}-${p.repeatHeader ? "r" : ""}`} className="flow-root">
                      <ReportUnit unit={units[p.index]!} repeat={!!p.repeatHeader} />
                    </div>
                  ))}
                </div>
                <div className="absolute inset-x-14 bottom-7 flex justify-between border-t border-border pt-2 text-[10px] text-muted-foreground">
                  <span>SID Marketing Plan Generator</span>
                  <span>صفحة {pi + 2} من {total}</span>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    );
  },
);
