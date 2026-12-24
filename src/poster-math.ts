import { dice } from "./clinic-math";

/** All sizes are millimeters on an A2 sheet. */
export const W = 420;
export const H = 594;
const EDGE = 22;
export interface Words {
  title: string;
  line: string;
  when: string;
  where: string;
}
export interface Palette {
  name: string;
  /** The sheet, then the text color, then up to three shape colors. */
  ground: string;
  ink: string;
  shapes: [string, string, string];
}
export const PALETTES: Palette[] = [
  { name: "Signal", ground: "#ffffff", ink: "#111111", shapes: ["#e3202b", "#ffcf00", "#1746d1"] },
  { name: "Night", ground: "#111111", ink: "#ffffff", shapes: ["#ff5a1f", "#ffffff", "#7a5cff"] },
  { name: "Pool", ground: "#1746d1", ink: "#ffffff", shapes: ["#ff9fc6", "#ffcf00", "#111111"] },
  { name: "Citrus", ground: "#ffcf00", ink: "#111111", shapes: ["#ffffff", "#e3202b", "#111111"] },
  { name: "Rose", ground: "#ffb3d4", ink: "#3a0016", shapes: ["#e3202b", "#ffffff", "#3a0016"] },
  { name: "Leaf", ground: "#0b7a45", ink: "#ffffff", shapes: ["#b8f0cf", "#ffcf00", "#111111"] },
];
export const LAYOUTS = ["Tilt", "Disc", "Steps", "Bars", "Tiles"] as const;
export type Layout = (typeof LAYOUTS)[number];
export type Shape = { d: string; fill: string };
export interface Text {
  text: string;
  x: number;
  y: number;
  size: number;
  weight: number;
  /** The color right behind the words, for the contrast check. */
  on: string;
  fill: string;
  role: "title" | "small";
}
export interface Sheet {
  shapes: Shape[];
  texts: Text[];
  /** The whole composition can turn around the middle of the sheet. */
  turn: number;
}
/** Width of the words in millimeters at a given size. */
export type Measure = (text: string, size: number, weight: number) => number;

const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

/** Splits a title into lines and finds the largest size that fits the box. */
export function fitTitle(title: string, w: number, h: number, measure: Measure, leading = 0.86): { lines: string[]; size: number } {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return { lines: [], size: 0 };
  let best = { lines: [title], size: 0 };
  const cuts = 2 ** Math.min(words.length - 1, 9);
  for (let mask = 0; mask < cuts; mask++) {
    const lines = [words[0] ?? ""];
    words.slice(1).forEach((word, i) => {
      if (mask & (1 << i)) lines.push(word);
      else lines[lines.length - 1] += ` ${word}`;
    });
    const wide = Math.max(...lines.map((l) => measure(l, 100, 900)));
    const size = Math.min((w / wide) * 100, h / (lines.length * leading));
    if (size > best.size) best = { lines, size };
  }
  return best;
}

export function compose(words: Words, layout: Layout, p: Palette, seed: number, measure: Measure): Sheet {
  const roll = dice(seed * 7919 + LAYOUTS.indexOf(layout));
  const between = (a: number, b: number) => a + (b - a) * roll();
  const [a, b, c] = p.shapes;
  const shapes: Shape[] = [];
  const texts: Text[] = [];
  const small = 21;
  const put = (text: string, x: number, y: number, size: number, role: Text["role"], on = p.ground, fill = p.ink) => {
    // Long lines shrink to stay on the sheet.
    const room = W - EDGE - x;
    const wide = measure(text, size, role === "title" ? 900 : 700);
    if (text.trim())
      texts.push({ text, x, y, size: role === "small" && wide > room ? (size * room) / wide : size, weight: role === "title" ? 900 : 700, on, fill, role });
  };
  const title = (x: number, y: number, w: number, h: number, on = p.ground, fill = p.ink, step = 0) => {
    const f = fitTitle(words.title, w - step * 3, h, measure);
    f.lines.forEach((l, i) => {
      put(l, x + Math.min(i, 3) * step, y + f.size * (0.72 + i * 0.86), f.size, "title", on, fill);
    });
    return y + f.size * (0.72 + Math.max(0, f.lines.length - 1) * 0.86);
  };
  const foot = (y: number, x = EDGE, gap = 27, on = p.ground, fill = p.ink) => {
    [words.line, words.when, words.where]
      .filter((t) => t.trim())
      .forEach((t, i) => {
        put(t, x, y + i * gap, small, "small", on, fill);
      });
  };
  let turn = 0;
  if (layout === "Tilt") {
    turn = roll() < 0.5 ? -14 : 14;
    const top = between(40, 90);
    shapes.push(
      { d: rect(-200, top, W + 400, 74), fill: a },
      { d: rect(-200, top + 88, between(260, 460), 30), fill: b },
      { d: rect(between(250, 330), 470, 400, 300), fill: c },
    );
    title(EDGE + 38, top + 142, W - 2 * EDGE - 76, 190);
    foot(410, EDGE + 38, 27);
    // Small words stay clear of the block at the bottom right.
  } else if (layout === "Disc") {
    const r = between(150, 185);
    const x = between(150, 270);
    shapes.push(
      { d: disc(x, 205, r), fill: a },
      { d: disc(x + between(-60, 60), 205 + between(-30, 40), r * between(0.36, 0.5)), fill: b },
      { d: rect(0, H - 14, W, 14), fill: c },
    );
    title(EDGE, 398, W - 2 * EDGE, 88);
    foot(514, EDGE, 24);
  } else if (layout === "Steps") {
    const n = 5;
    const s = W / n;
    for (let i = 0; i < n; i++) shapes.push({ d: rect(i * s, H - (i + 1) * s * between(0.62, 0.95), s + 0.5, H), fill: [a, b, c][(i + seed) % 3] ?? a });
    title(EDGE, EDGE + 82, W - 2 * EDGE - 20, 150, p.ground, p.ink, 24);
    foot(EDGE + 18, EDGE, 25);
  } else if (layout === "Bars") {
    const n = 7;
    const s = (W - 2 * EDGE) / n;
    for (let i = 0; i < n; i++) shapes.push({ d: rect(EDGE + i * s, EDGE, s - 6, between(60, 316)), fill: [a, b, c][Math.floor(roll() * 3)] ?? a });
    const y = title(EDGE, 362, W - 2 * EDGE, 120);
    foot(Math.max(y + 34, 512), EDGE, 25);
  } else {
    const s = W / 4;
    for (let i = 0; i < 12; i++) {
      const x = (i % 4) * s;
      const y = Math.floor(i / 4) * s;
      const [f, g] = [Math.floor(roll() * 3), Math.floor(roll() * 5)];
      const fill = p.shapes[f as 0 | 1 | 2];
      const other = p.shapes[((f + 1 + Math.floor(roll() * 2)) % 3) as 0 | 1 | 2];
      shapes.push({ d: rect(x, y, s + 0.4, s + 0.4), fill });
      if (g === 0) shapes.push({ d: disc(x + s / 2, y + s / 2, s / 2), fill: other });
      if (g === 1) shapes.push({ d: `M${x} ${y}h${s}a${s} ${s} 0 0 1 ${-s} ${s}z`, fill: other });
      if (g === 2) shapes.push({ d: `M${x} ${y + s}a${s / 2} ${s / 2} 0 0 1 ${s} 0z`, fill: other });
      if (g === 3) shapes.push({ d: `M${x} ${y + s}h${s}v${-s}z`, fill: other });
    }
    title(EDGE, 344, W - 2 * EDGE, 138);
    foot(518, EDGE, 24);
  }
  return { shapes, texts, turn };
}

export const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string): number => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};
const CAP = 0.686;
/** Meters away where capital letters still fill a quarter of a degree, about three times what sharp eyes need at the limit. */
export const reach = (size: number): number => (size * CAP) / 1000 / Math.tan((0.25 * Math.PI) / 180);

export function review(s: Sheet) {
  const titles = s.texts.filter((t) => t.role === "title");
  const smalls = s.texts.filter((t) => t.role === "small");
  const big = Math.max(0, ...titles.map((t) => t.size));
  const least = Math.min(...smalls.map((t) => t.size), big || Number.POSITIVE_INFINITY);
  return {
    title: reach(big),
    small: Number.isFinite(least) ? reach(least) : 0,
    ratio: least > 0 && Number.isFinite(least) ? big / least : 0,
    contrast: Math.min(21, ...s.texts.map((t) => contrast(t.fill, t.on))),
  };
}
