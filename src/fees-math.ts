export interface Plan {
  start: number;
  monthly: number;
  years: number;
  /** Yearly growth before fees, in percent. */
  growth: number;
  /** Yearly fees, in percent of the balance. */
  high: number;
  low: number;
}
/** Fees come out of the balance every year, so they are taken from the growth rate. Money goes in at the end of each month. */
export function balance(p: Plan, fee: number, months = p.years * 12): number {
  const r = (1 + (p.growth - fee) / 100) ** (1 / 12) - 1;
  const grown = (1 + r) ** months;
  return p.start * grown + (Math.abs(r) < 1e-12 ? p.monthly * months : (p.monthly * (grown - 1)) / r);
}
export const paidIn = (p: Plan, months = p.years * 12): number => p.start + p.monthly * months;

export function compare(p: Plan) {
  const free = balance(p, 0);
  const high = balance(p, p.high);
  const low = balance(p, p.low);
  // How much longer the costly fund needs to reach what the cheap one has.
  let more = 0;
  while (more < 1200 && balance(p, p.high, p.years * 12 + more) < low) more++;
  return { free, high, low, lost: free - high, share: free > 0 ? (free - high) / free : 0, gap: low - high, more: more < 1200 ? more : null };
}
/** One stop every few years, for the row of discs. */
export function stops(p: Plan, count = 6) {
  const step = Math.max(1, Math.ceil(p.years / count));
  const at: number[] = [];
  for (let y = p.years; y > 0; y -= step) at.unshift(y);
  return at.map((y) => {
    const free = balance(p, 0, y * 12);
    const kept = balance(p, p.high, y * 12);
    return { year: y, free, kept, share: free > 0 ? (free - kept) / free : 0 };
  });
}
