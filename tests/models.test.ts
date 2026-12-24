import { describe, expect, it } from "vitest";
import { arrivals, best, oneDay, outcome } from "../src/clinic-math";
import { balance, compare, paidIn, stops } from "../src/fees-math";
import { floats, holds, longestRun, SAMPLES, verdict, wif } from "../src/loom-math";
import { compose, contrast, fitTitle, H, LAYOUTS, type Measure, PALETTES, reach, review, W } from "../src/poster-math";

const sample = (n: string) => {
  const s = SAMPLES.find((x) => x.name === n);
  if (!s) throw new Error(n);
  return s.draft;
};

describe("loom", () => {
  it("measures runs in a list that repeats", () => {
    expect(longestRun([true, false])).toBe(1);
    expect(longestRun([true, false, false, true])).toBe(2);
    expect(longestRun([true, true])).toBe(Number.POSITIVE_INFINITY);
  });
  it("knows the floats of the classic weaves", () => {
    expect(floats(sample("Stripe"))).toEqual({ warp: 1, weft: 1 });
    expect(floats(sample("Twill"))).toEqual({ warp: 2, weft: 2 });
    expect(floats(sample("Satin"))).toEqual({ warp: 7, weft: 7 });
  });
  it("tells one cloth from two loose layers", () => {
    for (const s of SAMPLES) expect(holds(s.draft)).toBe(s.name !== "Two layers");
    expect(verdict(sample("Two layers"))[0]).toContain("separate layers");
  });
  it("notices a thread that is never woven", () => {
    const d = {
      ...sample("Stripe"),
      tieup: [
        [0, 2],
        [0, 1, 3],
      ],
    };
    expect(holds(d)).toBe(false);
    expect(verdict(d)[0]).toBe("This cloth falls apart.");
  });
  it("writes a file that loom software can read", () => {
    const t = wif(sample("Twill"), ["#ff0000", "#00ff00", "#0000ff", "#000000", "#ffffff"], 8, 8);
    expect(t).toContain("[TIEUP]\r\n1=1,2\r\n2=2,3\r\n3=3,4\r\n4=1,4");
    expect(t).toContain("[COLOR TABLE]\r\n1=255,0,0");
    expect(t).toContain("Rising Shed=true");
  });
});

describe("fees", () => {
  const p = { start: 0, monthly: 500, years: 30, growth: 6, high: 1, low: 0.05 };
  it("matches the closed formula for a yearly deposit", () => {
    expect(balance({ ...p, monthly: 0, start: 1000, years: 10 }, 0)).toBeCloseTo(1000 * 1.06 ** 10, 6);
  });
  it("matches a month by month ledger", () => {
    let b = 0;
    const r = 1.05 ** (1 / 12) - 1;
    for (let m = 0; m < 360; m++) b = b * (1 + r) + 500;
    expect(balance(p, 1)).toBeCloseTo(b, 4);
  });
  it("adds up plain savings when growth equals the fee", () => {
    expect(balance({ ...p, growth: 1 }, 1)).toBeCloseTo(paidIn(p), 6);
  });
  it("finds how much longer the costly fund needs", () => {
    const c = compare(p);
    expect(balance(p, p.high, 360 + (c.more ?? 0))).toBeGreaterThanOrEqual(c.low);
    expect(balance(p, p.high, 359 + (c.more ?? 0))).toBeLessThan(c.low);
  });
  it("ends the row of discs on the last year", () => {
    expect(stops(p).at(-1)?.year).toBe(30);
    expect(stops({ ...p, years: 7 }).map((s) => s.year)).toEqual([1, 3, 5, 7]);
  });
});

describe("clinic", () => {
  const d = { slots: 20, miss: 18, empty: 150, over: 90 };
  it("gives chances that add up to one", () => {
    const row = arrivals(24, 0.82);
    expect(row.reduce((a, b) => a + b)).toBeCloseTo(1, 10);
    expect(row.reduce((a, b, k) => a + b * k, 0)).toBeCloseTo(24 * 0.82, 10);
  });
  it("books exactly full when everyone comes", () => {
    expect(best({ ...d, miss: 0 }).booked).toBe(20);
  });
  it("beats its neighbors", () => {
    const b = best(d);
    expect(outcome(d, b.booked - 1).cost).toBeGreaterThanOrEqual(b.cost);
    expect(outcome(d, b.booked + 1).cost).toBeGreaterThanOrEqual(b.cost);
  });
  it("books fewer when a crowded day costs more", () => {
    expect(best({ ...d, over: 400 }).booked).toBeLessThan(best(d).booked);
  });
  it("agrees with ten thousand simulated days", () => {
    let over = 0;
    for (let s = 0; s < 10000; s++) if (oneDay(24, 18, s).filter(Boolean).length > 20) over++;
    expect(over / 10000).toBeCloseTo(outcome(d, 24).crowded, 1);
  });
});

describe("poster", () => {
  const measure: Measure = (t, size) => t.length * size * 0.58;
  const words = { title: "Night school for curious people", line: "Six free evenings", when: "Thursdays, 7 p.m.", where: "The old print hall" };
  it("fits every title in its box", () => {
    const f = fitTitle(words.title, 300, 100, measure);
    for (const l of f.lines) expect(measure(l, f.size, 900)).toBeLessThanOrEqual(300.001);
    expect(f.lines.length * f.size * 0.86).toBeLessThanOrEqual(100.001);
  });
  it("keeps the words on the sheet and readable in every layout, palette and shuffle", () => {
    for (const l of LAYOUTS)
      for (const p of PALETTES)
        for (let seed = 1; seed < 9; seed++) {
          const s = compose(words, l, p, seed, measure);
          const t = (s.turn * Math.PI) / 180;
          for (const x of s.texts) {
            const w = measure(x.text, x.size, x.weight);
            for (const [px, py] of [
              [x.x, x.y],
              [x.x + w, x.y],
              [x.x, x.y - x.size * 0.7],
              [x.x + w, x.y - x.size * 0.7],
            ] as [number, number][]) {
              const X = W / 2 + (px - W / 2) * Math.cos(t) - (py - H / 2) * Math.sin(t);
              const Y = H / 2 + (px - W / 2) * Math.sin(t) + (py - H / 2) * Math.cos(t);
              expect(X, `${l} ${x.text}`).toBeGreaterThan(0);
              expect(X, `${l} ${x.text}`).toBeLessThan(W + 0.01);
              expect(Y, `${l} ${x.text}`).toBeGreaterThan(0);
              expect(Y, `${l} ${x.text}`).toBeLessThan(H);
            }
          }
          expect(review(s).contrast).toBeGreaterThanOrEqual(4.5);
        }
  });
  it("measures contrast and distance", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(reach(100)).toBeCloseTo(15.7, 1);
  });
  it("draws the same poster from the same number", () => {
    const go = () => JSON.stringify(compose(words, "Tiles", PALETTES[0] as (typeof PALETTES)[0], 4, measure));
    expect(go()).toBe(go());
  });
});
