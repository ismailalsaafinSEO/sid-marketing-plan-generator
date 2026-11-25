import type { Cell, Col, Tag, Unit } from "./units";

const TagPill = ({ tag }: { tag: Tag | undefined }) =>
  tag ? (
    <span className={`mr-1 inline-block rounded px-1.5 text-[9px] leading-[16px] ${tag === "user" ? "bg-primary-soft text-primary" : "bg-warning-soft text-warning"}`}>
      {tag === "user" ? "من المدخلات" : "استنتاج"}
    </span>
  ) : null;

function grid(cols: Col[]) {
  return { display: "grid", gridTemplateColumns: cols.map((c) => `${c.w}fr`).join(" ") } as const;
}

function CellView({ c }: { c: Cell }) {
  if (typeof c === "string") return <span>{c}</span>;
  return (
    <span>
      <span className={c.strong ? "font-semibold text-navy" : ""}>{c.main}</span>
      <TagPill tag={c.tag} />
      {c.sub ? <span className="block text-[9.5px] text-muted-foreground">{c.sub}</span> : null}
    </span>
  );
}

const TONE = { s: "border-success bg-success-soft", w: "border-destructive/60 bg-muted", o: "border-primary bg-primary-soft", t: "border-warning bg-warning-soft" };
const CALLOUT = { info: "border-primary bg-primary-soft", warn: "border-warning bg-warning-soft", success: "border-success bg-success-soft" };

export function ReportUnit({ unit: u, repeat }: { unit: Unit; repeat?: boolean }) {
  switch (u.t) {
    case "pagebreak":
      return null;
    case "space":
      return <div style={{ height: u.h }} />;
    case "deliverable":
      return (
        <div className="pb-5">
          <div className="flex items-center gap-4 rounded-xl bg-navy-gradient px-6 py-5 text-navy-foreground">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-foreground/15 font-display text-2xl font-bold">{u.code}</div>
            <div>
              <div className="font-display text-[20px] font-bold leading-snug">{u.title}</div>
              <div className="text-[11px] opacity-80">{u.subtitle}</div>
            </div>
          </div>
        </div>
      );
    case "h1":
      return (
        <div className="flex items-center gap-3 pb-3 pt-3">
          <span className="font-display text-[13px] font-bold text-primary">{u.num}</span>
          <h2 className="font-display text-[17px] font-bold text-navy">{u.text}</h2>
          <span className="h-px flex-1 bg-border" />
        </div>
      );
    case "h2":
      return <h3 className="pb-2 pt-2 font-display text-[13.5px] font-medium text-navy">{u.text}</h3>;
    case "p":
      return <p className={`pb-2.5 leading-[1.85] ${u.muted ? "text-[10.5px] text-muted-foreground" : "text-[12px]"}`}>{u.text}</p>;
    case "bullet":
      return (
        <div className="flex gap-2 pb-1.5 text-[12px] leading-[1.8]">
          <span className="mt-[3px] flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary-soft text-[9.5px] font-bold text-primary">{u.num ?? "•"}</span>
          <div>
            {u.title ? <span className="font-semibold text-navy">{u.title}: </span> : null}
            {u.text}
            <TagPill tag={u.tag} />
          </div>
        </div>
      );
    case "callout":
      return (
        <div className="pb-3">
          <div className={`rounded-lg border-r-4 px-4 py-2.5 text-[11.5px] leading-[1.8] ${CALLOUT[u.tone]}`}>
            {u.title ? <span className="font-semibold text-navy">{u.title}: </span> : null}
            {u.text}
          </div>
        </div>
      );
    case "stats":
      return (
        <div className="grid grid-cols-4 gap-2.5 pb-2">
          {u.items.map((s) => (
            <div key={s.label} className="rounded-lg border border-border bg-muted px-3 py-2.5">
              <div className="text-[10px] text-muted-foreground">{s.label}</div>
              <div className="font-display text-[14px] font-bold text-navy">{s.value}</div>
              {s.hint ? <div className="truncate text-[9.5px] text-muted-foreground">{s.hint}</div> : null}
            </div>
          ))}
        </div>
      );
    case "thead":
      return (
        <div style={grid(u.cols)} className={`rounded-t-md bg-navy text-[10.5px] font-semibold text-navy-foreground ${repeat ? "opacity-95" : ""}`}>
          {u.cols.map((c) => (
            <div key={c.label} className="px-2 py-2">{c.label}</div>
          ))}
        </div>
      );
    case "trow":
      return (
        <div style={grid(u.cols)} className={`border-x border-b border-border text-[10.5px] leading-[1.65] ${u.emphasis ? "bg-primary-soft" : u.zebra ? "bg-muted" : "bg-surface"}`}>
          {u.cells.map((c, i) => (
            <div key={i} className="break-words px-2 py-1.5">
              <CellView c={c} />
            </div>
          ))}
        </div>
      );
    case "card":
      return (
        <div className="pb-3">
          <div className="overflow-hidden rounded-lg border border-border">
            <div className="flex items-center justify-between gap-3 bg-primary-soft px-4 py-2">
              <div className="font-display text-[13px] font-bold text-navy">{u.title}</div>
              {u.badge ? <div className="shrink-0 rounded bg-surface px-2 text-[10px] font-semibold leading-[20px] text-primary">{u.badge}</div> : null}
            </div>
            {u.sub ? <div className="border-b border-border px-4 py-1.5 text-[10.5px] text-muted-foreground">{u.sub}</div> : null}
            {u.rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[120px_1fr] border-b border-border text-[10.5px] leading-[1.65] last:border-b-0">
                <div className="bg-muted px-3 py-1.5 font-semibold text-navy">{k}</div>
                <div className="px-3 py-1.5">{v}</div>
              </div>
            ))}
          </div>
        </div>
      );
    case "swot":
      return (
        <div className="grid grid-cols-2 gap-3 pb-3">
          {u.items.map((q) => (
            <div key={q.title} className={`rounded-lg border-t-4 px-3 py-2.5 ${TONE[q.tone]}`}>
              <div className="pb-1 font-display text-[13px] font-bold text-navy">{q.title}</div>
              {q.list.map((x, i) => (
                <div key={i} className="text-[10.5px] leading-[1.75]">• {x.text} <TagPill tag={x.tag} /></div>
              ))}
            </div>
          ))}
        </div>
      );
    case "bars":
      return (
        <div className="space-y-2 pb-2">
          {u.items.map((b) => (
            <div key={b.label} className="text-[10.5px]">
              <div className="flex justify-between pb-0.5"><span className="font-semibold text-navy">{b.label}</span><span>{b.value}</span></div>
              <div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary-gradient" style={{ width: `${Math.max(1, b.pct)}%` }} /></div>
            </div>
          ))}
        </div>
      );
    case "field":
      return (
        <div className="pb-3">
          <div className="pb-1 text-[11.5px] font-semibold text-navy">{u.label}</div>
          <div className="rounded-md border border-input px-3">
            {Array.from({ length: u.lines }).map((_, i) => (
              <div key={i} className="h-[28px] border-b border-dashed border-border last:border-b-0" />
            ))}
          </div>
        </div>
      );
  }
}
