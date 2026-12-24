import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import "@fontsource-variable/epilogue";
import "./base.css";
import "./loom.css";
import { type Draft, floats, holds, lifted, SAMPLES, verdict, wif } from "./loom-math";
import { Back, Choice, Foot, save, show, useSaid, useSettings } from "./ui";

const SETS: Record<string, string[]> = {
  Brick: ["#f3e3c3", "#c8321f", "#17324a", "#e9a21b", "#e98f86"],
  Forest: ["#f0ead6", "#0d5c46", "#111827", "#e4572e", "#a9c9a4"],
  Night: ["#ffffff", "#1f35c7", "#101010", "#ffcf00", "#8fb8ff"],
  Plum: ["#ffe3d3", "#7b1e4f", "#2a1236", "#f27a54", "#c9a3e0"],
};
const list = z.array(z.number().int().min(0).max(7)).min(1).max(32);
const Schema = z.object({
  name: z.string().max(40),
  set: z.enum(Object.keys(SETS) as [string, ...string[]]),
  draft: z.object({
    shafts: z.number().int().min(2).max(8),
    threading: list,
    treadling: list,
    tieup: z
      .array(z.array(z.number().int().min(0).max(7)))
      .min(1)
      .max(8),
    warp: list,
    weft: list,
  }),
});
const first = SAMPLES[1] as (typeof SAMPLES)[number];

/** Fills the screen with cloth. Each thread is a short bar with a gap beside it, so the crossings read as weaving. */
function Cloth({ d, colors }: { d: Draft; colors: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState([0, 0]);
  useEffect(() => {
    const box = ref.current?.parentElement;
    if (!box) return;
    const watch = new ResizeObserver(() => setSize([box.clientWidth, box.clientHeight]));
    watch.observe(box);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext("2d");
    const [w = 0, h = 0] = size;
    if (!c || !g || !w || !h) return;
    const k = Math.min(2, devicePixelRatio || 1);
    c.width = w * k;
    c.height = h * k;
    g.scale(k, k);
    const s = w < 700 ? 13 : 19;
    g.fillStyle = "#0a1a17";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y * s < h; y++)
      for (let x = 0; x * s < w; x++) {
        const up = lifted(d, x, y);
        const warp = colors[d.warp[x % d.warp.length] ?? 0] ?? "#fff";
        const weft = colors[d.weft[y % d.weft.length] ?? 0] ?? "#fff";
        const a = s * 0.09;
        g.fillStyle = up ? weft : warp;
        if (up) g.fillRect(x * s, y * s + a, s, s - 2 * a);
        else g.fillRect(x * s + a, y * s, s - 2 * a, s);
        g.fillStyle = up ? warp : weft;
        if (up) g.fillRect(x * s + a, y * s - 0.5, s - 2 * a, s + 1);
        else g.fillRect(x * s - 0.5, y * s + a, s + 1, s - 2 * a);
      }
  }, [d, colors, size]);
  return <canvas ref={ref} role="img" aria-label="The woven cloth" />;
}

/** A grid of squares that can be painted. Arrow keys move between squares, so the whole grid is one tab stop. */
function Squares(p: {
  label: string;
  rows: number;
  cols: number;
  on: (r: number, c: number) => boolean;
  name: (r: number, c: number) => string;
  toggle?: (r: number, c: number) => void;
}) {
  const [at, setAt] = useState([0, 0]);
  const box = useRef<HTMLFieldSetElement>(null);
  const move = (e: KeyboardEvent) => {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!step) return;
    e.preventDefault();
    const r = Math.max(0, Math.min(p.rows - 1, (at[0] ?? 0) + (step[0] ?? 0)));
    const c = Math.max(0, Math.min(p.cols - 1, (at[1] ?? 0) + (step[1] ?? 0)));
    setAt([r, c]);
    box.current?.querySelector<HTMLButtonElement>(`[data-at="${r}-${c}"]`)?.focus();
  };
  return (
    <fieldset ref={box} aria-label={p.label} className="squares" style={{ gridTemplateColumns: `repeat(${p.cols}, 1fr)` }}>
      {Array.from({ length: p.rows * p.cols }, (_, i) => {
        const r = Math.floor(i / p.cols);
        const c = i % p.cols;
        return (
          <button
            key={`${r}-${c}`}
            data-at={`${r}-${c}`}
            type="button"
            tabIndex={at[0] === r && at[1] === c ? 0 : -1}
            aria-pressed={p.on(r, c)}
            aria-label={p.name(r, c)}
            onFocus={() => setAt([r, c])}
            onKeyDown={move}
            onClick={() => p.toggle?.(r, c)}
          />
        );
      })}
    </fieldset>
  );
}

function Loom() {
  const [s, set, link] = useSettings(Schema, { name: first.name, set: "Brick", draft: first.draft });
  const { said, setSaid, copy } = useSaid();
  const d = s.draft;
  const colors = SETS[s.set] ?? [];
  const [line, why] = useMemo(() => verdict(d), [d]);
  const f = floats(d);
  const edit = (draft: Partial<Draft>) => set({ name: "Your own", draft: { ...d, ...draft } });
  const top = (r: number) => d.shafts - 1 - r;
  const skip = (n: number) => (Number.isFinite(n) ? `${n} ${n === 1 ? "thread" : "threads"}` : "Never woven");
  const stripe = (key: "warp" | "weft") => {
    const all = d[key];
    return (
      <fieldset className="stripe">
        <legend>{key === "warp" ? "Colors going up" : "Colors going across"}</legend>
        {all.map((c, i) => (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: the position is the thread.
            key={i}
            type="button"
            style={{ background: colors[c] }}
            aria-label={`Thread ${i + 1}, color ${c + 1}. Change it`}
            onClick={() => edit({ [key]: all.map((v, k) => (k === i ? (v + 1) % colors.length : v)) })}
          />
        ))}
        <button type="button" className="step" aria-label="Add a thread" disabled={all.length >= 24} onClick={() => edit({ [key]: [...all, all.at(-1) ?? 0] })}>
          +
        </button>
        <button type="button" className="step" aria-label="Remove a thread" disabled={all.length < 2} onClick={() => edit({ [key]: all.slice(0, -1) })}>
          −
        </button>
      </fieldset>
    );
  };
  return (
    <main>
      <div className="cloth">
        <Cloth d={d} colors={colors} />
      </div>
      <div className="desk">
        <Back name="Loom" />
        <h1 aria-live="polite">{line}</h1>
        <p className="lede">{why}</p>
        <Choice
          label="Start from a weave"
          options={SAMPLES.map((x) => x.name)}
          value={s.name}
          onPick={(n) => set({ name: n, draft: SAMPLES.find((x) => x.name === n)?.draft ?? d })}
        />
        <Choice
          label="Yarn"
          options={Object.keys(SETS)}
          value={s.set}
          onPick={(v) => set({ set: v })}
          swatch={(v) => (
            <i className="yarn" aria-hidden="true">
              {SETS[v]?.map((c) => (
                <u key={c} style={{ background: c }} />
              ))}
            </i>
          )}
        />
        {stripe("warp")}
        {stripe("weft")}
        <section>
          <h2>The draft</h2>
          <p>Weavers write cloth down this way. Click a square and watch the cloth change.</p>
          <div className="draft" style={{ gridTemplateColumns: `${d.threading.length}fr ${d.tieup.length}fr` }}>
            <Squares
              label="Threading: which shaft holds each thread"
              rows={d.shafts}
              cols={d.threading.length}
              on={(r, c) => d.threading[c] === top(r)}
              name={(r, c) => `Thread ${c + 1} on shaft ${top(r) + 1}`}
              toggle={(r, c) => edit({ threading: d.threading.map((v, i) => (i === c ? top(r) : v)) })}
            />
            <Squares
              label="Tie-up: which shafts each pedal lifts"
              rows={d.shafts}
              cols={d.tieup.length}
              on={(r, c) => !!d.tieup[c]?.includes(top(r))}
              name={(r, c) => `Pedal ${c + 1} lifts shaft ${top(r) + 1}`}
              toggle={(r, c) => edit({ tieup: d.tieup.map((v, i) => (i !== c ? v : v.includes(top(r)) ? v.filter((x) => x !== top(r)) : [...v, top(r)])) })}
            />
            <div className="down" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${d.threading.length}, 1fr)` }}>
              {d.treadling.flatMap((_, r) =>
                d.threading.map((_, c) => {
                  const color = lifted(d, c, r) ? d.warp[c % d.warp.length] : d.weft[r % d.weft.length];
                  // biome-ignore lint/suspicious/noArrayIndexKey: the position is the crossing.
                  return <i key={`${r}-${c}`} style={{ background: colors[color ?? 0] }} />;
                }),
              )}
            </div>
            <Squares
              label="Treadling: which pedal is pressed for each row"
              rows={d.treadling.length}
              cols={d.tieup.length}
              on={(r, c) => d.treadling[r] === c}
              name={(r, c) => `Row ${r + 1} uses pedal ${c + 1}`}
              toggle={(r, c) => edit({ treadling: d.treadling.map((v, i) => (i === r ? c : v)) })}
            />
          </div>
        </section>
        <dl>
          <div>
            <dt>Longest skip going up</dt>
            <dd>{skip(f.warp)}</dd>
          </div>
          <div>
            <dt>Longest skip going across</dt>
            <dd>{skip(f.weft)}</dd>
          </div>
          <div>
            <dt>Holds together</dt>
            <dd>{holds(d) ? "Yes" : "No"}</dd>
          </div>
        </dl>
        <div className="row">
          <button
            type="button"
            className="main"
            onClick={() => {
              save(`${s.name.toLowerCase().replace(/[^a-z]+/g, "-")}.wif`, wif(d, colors), "text/plain");
              setSaid("Loom file saved");
            }}
          >
            Download for a loom (WIF)
          </button>
          <button type="button" onClick={() => copy(link(), "Link copied")}>
            Copy a link
          </button>
          <span role="status">{said}</span>
        </div>
        <Foot>
          The check that cloth holds together follows a result C. R. J. Clapham published in 1980. The advice on skips is a rule of thumb, and yarn thickness
          matters too. WIF is the file format loom programs share.
        </Foot>
      </div>
    </main>
  );
}
show(<Loom />);
