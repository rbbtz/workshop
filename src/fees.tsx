import { z } from "zod";
import "@fontsource-variable/darker-grotesque";
import "./base.css";
import "./fees.css";
import { compare, type Plan, paidIn, stops } from "./fees-math";
import { Back, dollars, Foot, Slider, show, useSaid, useSettings } from "./ui";

const Schema = z.object({
  start: z.number().min(0).max(500000),
  monthly: z.number().min(0).max(5000),
  years: z.number().int().min(1).max(45),
  growth: z.number().min(0).max(12),
  high: z.number().min(0).max(3),
  low: z.number().min(0).max(3),
});
const START: Plan = { start: 5000, monthly: 400, years: 30, growth: 6, high: 1, low: 0.05 };
const pct = (v: number, n = 0) => `${(v * 100).toFixed(n)}%`;

/** A disc with a slice pulled out of it. */
function Disc({ r, share, label }: { r: number; share: number; label: string }) {
  const cut = Math.min(0.9999, Math.max(0, share)) * 2 * Math.PI;
  const edge = (a: number) => `${100 + r * Math.sin(a)} ${100 - r * Math.cos(a)}`;
  const arc = (a: number, b: number) => `M100 100L${edge(a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${edge(b)}z`;
  const mid = cut / 2;
  return (
    <svg viewBox="0 0 218 200" role="img" aria-label={label}>
      <path d={arc(cut, 2 * Math.PI)} fill="var(--ink)" />
      {share > 0.0005 && <path d={arc(0, cut)} fill="var(--lost)" transform={`translate(${Math.sin(mid) * r * 0.13} ${-Math.cos(mid) * r * 0.13})`} />}
    </svg>
  );
}

function Fees() {
  const [p, set, link] = useSettings(Schema, START);
  const { said, copy } = useSaid();
  const c = compare(p);
  const row = stops(p);
  const most = Math.max(...row.map((s) => s.free), 1);
  const late = c.more === null ? null : [Math.floor(c.more / 12), c.more % 12];
  const wait =
    late === null
      ? "The costly fund never catches up."
      : c.more === 0
        ? "Both funds get there together."
        : `The costly fund needs ${[late[0] && `${late[0]} more ${late[0] === 1 ? "year" : "years"}`, late[1] && `${late[1]} ${late[0] ? "" : "more "}${late[1] === 1 ? "month" : "months"}`].filter(Boolean).join(" and ")} to match the cheap one.`;
  const line = p.high === 0 ? "With no fee, you keep all of it." : `A ${p.high}% fee takes ${pct(c.share)} of the money.`;
  return (
    <main>
      <header>
        <Back name="Small Slice" />
        <h1 aria-live="polite">{line}</h1>
        <p className="lede">{`After ${p.years} ${p.years === 1 ? "year" : "years"}, that is ${dollars(c.lost)} gone from ${dollars(c.free)}. The fee is charged on the whole balance every year, so it grows with the balance.`}</p>
      </header>
      <section className="discs" aria-label="Balance over time">
        {row.map((s) => (
          <figure key={s.year}>
            <Disc r={Math.max(4, 92 * Math.sqrt(s.free / most))} share={s.share} label={`Year ${s.year}: ${pct(s.share, 1)} lost to the fee`} />
            <figcaption>
              <b>{`Year ${s.year}`}</b>
              <span>{dollars(s.kept)}</span>
              <span className="lost">{`${dollars(s.free - s.kept)} lost`}</span>
            </figcaption>
          </figure>
        ))}
      </section>
      <section className="work">
        <div>
          <h2>Your numbers</h2>
          <Slider label="Saved so far" min={0} max={200000} step={1000} value={p.start} shown={dollars(p.start)} onChange={(v) => set({ start: v })} />
          <Slider label="Added each month" min={0} max={3000} step={25} value={p.monthly} shown={dollars(p.monthly)} onChange={(v) => set({ monthly: v })} />
          <Slider label="Years" min={1} max={45} value={p.years} shown={String(p.years)} onChange={(v) => set({ years: v })} />
          <Slider
            label="Growth each year, before fees"
            min={0}
            max={12}
            step={0.5}
            value={p.growth}
            shown={`${p.growth}%`}
            onChange={(v) => set({ growth: v })}
          />
          <Slider
            label="Fee on the costly fund"
            min={0}
            max={3}
            step={0.05}
            value={p.high}
            shown={`${p.high}%`}
            onChange={(v) => set({ high: Math.round(v * 100) / 100, low: Math.min(p.low, v) })}
          />
          <Slider
            label="Fee on the cheap fund"
            min={0}
            max={3}
            step={0.05}
            value={p.low}
            shown={`${p.low}%`}
            onChange={(v) => set({ low: Math.round(v * 100) / 100, high: Math.max(p.high, v) })}
          />
        </div>
        <div className="race">
          <h2>{c.gap >= 0.5 ? `The cheap fund ends ${dollars(c.gap)} ahead` : "The two funds end level"}</h2>
          <p>{wait}</p>
          {(
            [
              ["No fee", c.free],
              [`${p.low}% fee`, c.low],
              [`${p.high}% fee`, c.high],
              ["What you put in", paidIn(p)],
            ] as const
          ).map(([k, v], i) => (
            <div key={k + String(i)} className="bar">
              <span>{k}</span>
              <b>{dollars(v)}</b>
              <i style={{ width: `${(v / Math.max(c.free, paidIn(p), 1)) * 100}%` }} />
            </div>
          ))}
          <div className="row">
            <button
              type="button"
              className="main"
              onClick={() =>
                copy(`${line} After ${p.years} years at ${p.growth}% growth, that is ${dollars(c.lost)} of ${dollars(c.free)}. ${wait}`, "Answer copied")
              }
            >
              Copy the answer
            </button>
            <button type="button" onClick={() => copy(link(), "Link copied")}>
              Copy a link
            </button>
            <button type="button" onClick={() => set(START)}>
              Start over
            </button>
            <span role="status">{said}</span>
          </div>
        </div>
      </section>
      <Foot>
        Growth is steady here and markets are not. Inflation and taxes are left out, so the real buying power would be lower. The disc area matches the balance
        and the slice matches the share lost. This is not financial advice.
      </Foot>
    </main>
  );
}
show(<Fees />);
