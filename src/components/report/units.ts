// Report "units" are the atomic, paginatable pieces of the PDF. They are plain data so pagination
// can be computed (and tested) independently from rendering.

export type Tag = "user" | "inference" | null;
export interface Col {
  label: string;
  w: number; // relative width
}
export interface RichCell {
  main: string;
  sub?: string;
  tag?: Tag;
  strong?: boolean;
}
export type Cell = string | RichCell;

export type Unit =
  | { t: "pagebreak" }
  | { t: "deliverable"; code: string; title: string; subtitle: string }
  | { t: "h1"; num: string; text: string }
  | { t: "h2"; text: string }
  | { t: "p"; text: string; muted?: boolean }
  | { t: "bullet"; text: string; tag?: Tag; num?: number; title?: string }
  | { t: "callout"; tone: "info" | "warn" | "success"; title?: string; text: string }
  | { t: "stats"; items: { label: string; value: string; hint?: string }[] }
  | { t: "thead"; table: string; cols: Col[] }
  | { t: "trow"; table: string; cols: Col[]; cells: Cell[]; zebra: boolean; emphasis?: boolean; last?: boolean }
  | { t: "card"; title: string; badge?: string; sub?: string; rows: [string, string][] }
  | { t: "swot"; items: { title: string; tone: "s" | "w" | "o" | "t"; list: { text: string; tag: Tag }[] }[] }
  | { t: "bars"; items: { label: string; pct: number; value: string }[] }
  | { t: "field"; label: string; lines: number }
  | { t: "space"; h: number };

export const KEEP_WITH_NEXT = new Set<Unit["t"]>(["deliverable", "h1", "h2", "thead"]);

export interface PlacedUnit {
  index: number;
  repeatHeader?: boolean;
}

/**
 * Packs measured units into pages of height `cap`.
 * - Headings and table headers stay with the following unit.
 * - A table continuing on a new page repeats its header.
 * - Spacers are dropped at the top of a page.
 */
export function paginate(units: Unit[], heights: number[], cap: number): PlacedUnit[][] {
  const pages: PlacedUnit[][] = [];
  let cur: PlacedUnit[] = [];
  let used = 0;
  const headerOf = new Map<string, number>();
  units.forEach((u, i) => {
    if (u.t === "thead") headerOf.set(u.table, i);
  });
  const h = (i: number) => heights[i] ?? 0;
  const flush = () => {
    if (cur.length) pages.push(cur);
    cur = [];
    used = 0;
  };
  for (let i = 0; i < units.length; i++) {
    const u = units[i]!;
    if (u.t === "pagebreak") {
      flush();
      continue;
    }
    if (u.t === "space" && cur.length === 0) continue;
    let need = h(i);
    let j = i;
    while (j + 1 < units.length && KEEP_WITH_NEXT.has(units[j]!.t) && units[j + 1]!.t !== "pagebreak") {
      j++;
      need += h(j);
    }
    if (u.t === "trow") {
      const hi = headerOf.get(u.table);
      if (cur.length > 0 && used + need > cap) flush();
      if (cur.length === 0 && hi !== undefined) {
        cur.push({ index: hi, repeatHeader: true });
        used += h(hi);
      }
    } else if (cur.length > 0 && used + need > cap) {
      flush();
    }
    cur.push({ index: i });
    used += h(i);
  }
  flush();
  return pages;
}

export function table(id: string, cols: Col[], rows: Cell[][], opts: { emphasisLast?: boolean } = {}): Unit[] {
  if (rows.length === 0) return [];
  const out: Unit[] = [{ t: "thead", table: id, cols }];
  rows.forEach((cells, i) =>
    out.push({
      t: "trow",
      table: id,
      cols,
      cells,
      zebra: i % 2 === 1,
      ...(opts.emphasisLast && i === rows.length - 1 ? { emphasis: true } : {}),
      ...(i === rows.length - 1 ? { last: true } : {}),
    }),
  );
  out.push({ t: "space", h: 14 });
  return out;
}
