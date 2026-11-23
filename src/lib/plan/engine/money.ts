import type { CurrencyInfo } from "./types";

/** Money is handled in integer minor units (1/100) to avoid floating-point drift. */
export function toMinor(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Splits an integer total across weights with the largest-remainder method.
 * The result always sums exactly to `total` (when total > 0 and any weight > 0).
 */
export function largestRemainder(total: number, weights: readonly number[]): number[] {
  const safe = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 0));
  const sum = safe.reduce((a, b) => a + b, 0);
  if (!Number.isInteger(total) || total <= 0 || sum <= 0) return safe.map(() => 0);
  const raw = safe.map((w) => (total * w) / sum);
  const floors = raw.map((r) => Math.floor(r));
  let remaining = total - floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r), w: safe[i] ?? 0 }))
    .filter((x) => x.w > 0)
    .sort((a, b) => b.frac - a.frac || b.w - a.w || a.i - b.i);
  let k = 0;
  while (remaining > 0 && order.length > 0) {
    const idx = order[k % order.length]!.i;
    floors[idx] = (floors[idx] ?? 0) + 1;
    remaining -= 1;
    k += 1;
  }
  return floors;
}

const nf = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export function formatMoney(minor: number, currency: CurrencyInfo): string {
  return `${nf.format(minor / 100)} ${currency.code}`;
}

export function formatNumber(n: number): string {
  return nf0.format(n);
}

export function formatPercentBp(bp: number): string {
  return `${(bp / 100).toFixed(2)}%`;
}

export function formatPercent(n: number, digits = 1): string {
  return `${n.toFixed(digits)}%`;
}
