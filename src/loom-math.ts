/** Weaving math. A draft says which shaft each warp thread hangs on, which shafts each treadle lifts and the order the treadles are pressed. */
export interface Draft {
  shafts: number;
  /** Shaft for each warp thread, from 0. */
  threading: number[];
  /** Shafts lifted by each treadle. */
  tieup: number[][];
  /** Treadle for each row, from 0. */
  treadling: number[];
  /** Palette index for each warp thread and each row. The lists repeat. */
  warp: number[];
  weft: number[];
}

/** True where the warp thread lies on top. */
export const lifted = (d: Draft, end: number, pick: number): boolean =>
  (d.tieup[d.treadling[pick % d.treadling.length] ?? 0] ?? []).includes(d.threading[end % d.threading.length] ?? 0);

/** The longest run in a list that repeats. A list with no change never ends. */
export function longestRun(on: boolean[]): number {
  const start = on.findIndex((v, i) => v !== on[(i + on.length - 1) % on.length]);
  if (start < 0) return Number.POSITIVE_INFINITY;
  let best = 0;
  let run = 0;
  for (let k = 0; k < on.length; k++) {
    const i = (start + k) % on.length;
    run = k > 0 && on[i] === on[(i + on.length - 1) % on.length] ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

/** A float is a thread that crosses several others without going under. */
export function floats(d: Draft): { warp: number; weft: number } {
  const ends = d.threading.length;
  const picks = d.treadling.length;
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  return {
    warp: Math.max(...range(ends).map((e) => longestRun(range(picks).map((p) => lifted(d, e, p))))),
    weft: Math.max(...range(picks).map((p) => longestRun(range(ends).map((e) => lifted(d, e, p))))),
  };
}

/**
 * Does the cloth hold together? Draw an arrow from each thread to every thread it covers.
 * The cloth is one piece only if the arrows let you travel from any thread to any other. If not, some threads lift off as a layer.
 */
export function holds(d: Draft): boolean {
  const ends = d.threading.length;
  const all = ends + d.treadling.length;
  const covers = (a: number, b: number) => {
    if (a < ends === b < ends) return false;
    return a < ends ? lifted(d, a, b - ends) : !lifted(d, b, a - ends);
  };
  const reach = (back: boolean) => {
    const seen = new Set([0]);
    const queue = [0];
    for (let a = queue.pop(); a !== undefined; a = queue.pop())
      for (let b = 0; b < all; b++)
        if (!seen.has(b) && (back ? covers(b, a) : covers(a, b))) {
          seen.add(b);
          queue.push(b);
        }
    return seen.size === all;
  };
  return reach(false) && reach(true);
}

export function verdict(d: Draft): [string, string] {
  const f = floats(d);
  const most = Math.max(f.warp, f.weft);
  if (!holds(d))
    return Number.isFinite(most)
      ? ["This cloth comes off the loom in separate layers.", "Some threads lie on top of all the others, so nothing ties them down."]
      : ["This cloth falls apart.", "At least one thread is never woven in."];
  if (most <= 2)
    return [
      `No thread skips more than ${most === 1 ? "one other" : "two others"}. This cloth is hard to snag.`,
      "Good for upholstery, bags and anything that gets rubbed.",
    ];
  if (most <= 4) return [`The longest skip is ${most} threads. This cloth drapes and still wears well.`, "Good for clothing and curtains."];
  return [`One thread skips ${most} others. This cloth will snag.`, "Long skips catch on rings and zippers. Keep it for wall pieces."];
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const plain4 = [
  [0, 2],
  [1, 3],
];
const twill = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
];
export const SAMPLES: { name: string; draft: Draft }[] = [
  {
    name: "Stripe",
    draft: {
      shafts: 4,
      threading: range(16).map((i) => i % 4),
      tieup: plain4,
      treadling: range(16).map((i) => i % 2),
      warp: [0, 0, 0, 0, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 1, 1],
      weft: [0, 0, 0, 0, 4, 4, 4, 4, 1, 1, 3, 3, 3, 3, 0, 0],
    },
  },
  {
    name: "Twill",
    draft: {
      shafts: 4,
      threading: range(16).map((i) => i % 4),
      tieup: twill,
      treadling: range(16).map((i) => i % 4),
      warp: [1],
      weft: [0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 2, 4, 4, 4, 4],
    },
  },
  {
    name: "Houndstooth",
    draft: {
      shafts: 4,
      threading: range(16).map((i) => i % 4),
      tieup: twill,
      treadling: range(16).map((i) => i % 4),
      warp: [0, 0, 0, 0, 1, 1, 1, 1],
      weft: [0, 0, 0, 0, 1, 1, 1, 1],
    },
  },
  {
    name: "Diamond",
    draft: {
      shafts: 4,
      threading: [0, 1, 2, 3, 0, 1, 2, 3, 2, 1, 0, 3, 2, 1],
      tieup: twill,
      treadling: [0, 1, 2, 3, 0, 1, 2, 3, 2, 1, 0, 3, 2, 1],
      warp: [3],
      weft: [1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0],
    },
  },
  {
    name: "Satin",
    draft: {
      shafts: 8,
      threading: range(16).map((i) => i % 8),
      tieup: range(8).map((i) => range(8).filter((s) => s !== i)),
      treadling: range(16).map((i) => (i * 3) % 8),
      warp: [0, 0, 0, 0, 0, 0, 0, 0, 4, 4, 4, 4, 4, 4, 4, 4],
      weft: [3],
    },
  },
  {
    name: "Two layers",
    draft: {
      shafts: 4,
      threading: range(16).map((i) => [0, 2, 1, 3][i % 4] ?? 0),
      tieup: [[0], [0, 1, 2], [1], [0, 1, 3]],
      treadling: range(16).map((i) => i % 4),
      warp: [2, 0],
      weft: [2, 0],
    },
  },
];

const INI = (name: string, rows: [string | number, string | number][]) => `[${name}]\r\n${rows.map(([k, v]) => `${k}=${v}`).join("\r\n")}\r\n`;
/** WIF is the plain text format that loom software and computer-driven looms share. */
export function wif(d: Draft, palette: string[], ends = 64, picks = 64): string {
  const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(",");
  const on = "true";
  const each = (n: number, f: (i: number) => string | number): [number, string | number][] => range(n).map((i) => [i + 1, f(i)]);
  return [
    INI("WIF", [
      ["Version", "1.1"],
      ["Date", "April 20, 1997"],
      ["Developers", "wif@mhsoft.com"],
      ["Source Program", "Workshop Loom"],
    ]),
    INI(
      "CONTENTS",
      ["COLOR PALETTE", "WEAVING", "WARP", "WEFT", "COLOR TABLE", "THREADING", "TIEUP", "TREADLING", "WARP COLORS", "WEFT COLORS"].map((k) => [k, on]),
    ),
    INI("COLOR PALETTE", [
      ["Entries", palette.length],
      ["Form", "RGB"],
      ["Range", "0,255"],
    ]),
    INI("WEAVING", [
      ["Shafts", d.shafts],
      ["Treadles", d.tieup.length],
      ["Rising Shed", on],
    ]),
    INI("WARP", [
      ["Threads", ends],
      ["Color", 1],
    ]),
    INI("WEFT", [
      ["Threads", picks],
      ["Color", 1],
    ]),
    INI(
      "COLOR TABLE",
      each(palette.length, (i) => rgb(palette[i] ?? "#000000")),
    ),
    INI(
      "THREADING",
      each(ends, (i) => (d.threading[i % d.threading.length] ?? 0) + 1),
    ),
    INI(
      "TIEUP",
      each(d.tieup.length, (i) =>
        (d.tieup[i] ?? [])
          .map((s) => s + 1)
          .sort((a, b) => a - b)
          .join(","),
      ),
    ),
    INI(
      "TREADLING",
      each(picks, (i) => (d.treadling[i % d.treadling.length] ?? 0) + 1),
    ),
    INI(
      "WARP COLORS",
      each(ends, (i) => (d.warp[i % d.warp.length] ?? 0) + 1),
    ),
    INI(
      "WEFT COLORS",
      each(picks, (i) => (d.weft[i % d.weft.length] ?? 0) + 1),
    ),
  ].join("\r\n");
}
