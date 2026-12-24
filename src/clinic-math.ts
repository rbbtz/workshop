export interface Day {
  slots: number;
  /** Share of patients who miss the visit, in percent. */
  miss: number;
  /** Cost of a slot nobody uses. */
  empty: number;
  /** Cost of a patient who comes and has to be squeezed in: overtime, delay and goodwill. */
  over: number;
}
/** The chance that exactly k of n patients arrive, for every k. */
export function arrivals(n: number, show: number): number[] {
  let row = [1];
  for (let i = 0; i < n; i++) {
    const next = new Array<number>(row.length + 1).fill(0);
    row.forEach((v, k) => {
      next[k] = (next[k] ?? 0) + v * (1 - show);
      next[k + 1] = (next[k + 1] ?? 0) + v * show;
    });
    row = next;
  }
  return row;
}
export function outcome(d: Day, booked: number) {
  const odds = arrivals(booked, 1 - d.miss / 100);
  let empty = 0;
  let over = 0;
  let crowded = 0;
  odds.forEach((v, k) => {
    empty += v * Math.max(0, d.slots - k);
    over += v * Math.max(0, k - d.slots);
    if (k > d.slots) crowded += v;
  });
  return { booked, odds, empty, over, crowded, cost: empty * d.empty + over * d.over };
}
/** Tries every booking level from full to double and keeps the cheapest. Ties go to fewer bookings. */
export function best(d: Day) {
  let pick = outcome(d, d.slots);
  for (let b = d.slots + 1; b <= d.slots * 2; b++) {
    const o = outcome(d, b);
    if (o.cost < pick.cost - 1e-9) pick = o;
  }
  return pick;
}
/** A repeatable stream of numbers from 0 to 1, so a shared link replays the same day. */
export function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const oneDay = (booked: number, miss: number, seed: number): boolean[] => {
  const roll = dice(seed);
  return Array.from({ length: booked }, () => roll() >= miss / 100);
};
