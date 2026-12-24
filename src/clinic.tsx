import { useMemo, useState } from "react";
import { z } from "zod";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "./base.css";
import "./clinic.css";
import { best, type Day, oneDay, outcome } from "./clinic-math";
import { Back, dollars, Foot, Slider, show, useSaid, useSettings } from "./ui";

const Schema = z.object({
  slots: z.number().int().min(4).max(40),
  miss: z.number().min(0).max(50),
  empty: z.number().min(0).max(1000),
  over: z.number().min(0).max(1000),
  /** Null follows the best answer. */
  booked: z.number().int().min(4).max(80).nullable(),
});
type Settings = z.infer<typeof Schema>;
const START: Settings = { slots: 20, miss: 18, empty: 150, over: 220, booked: null };

function Clinic() {
  const [s, set, link] = useSettings(Schema, START);
  const { said, copy } = useSaid();
  const [seed, setSeed] = useState(7);
  const day: Day = s;
  const top = useMemo(() => best({ slots: s.slots, miss: s.miss, empty: s.empty, over: s.over }), [s.slots, s.miss, s.empty, s.over]);
  const booked = Math.max(s.slots, Math.min(s.slots * 2, s.booked ?? top.booked));
  const now = outcome(day, booked);
  const full = outcome(day, s.slots);
  const came = oneDay(booked, s.miss, seed);
  const here = came.filter(Boolean).length;
  const saved = full.cost - top.cost;
  const line =
    top.booked === s.slots ? `Book ${s.slots}. Extra patients would cost more than empty chairs.` : `Book ${top.booked} patients for ${s.slots} slots.`;
  // Chairs fill first, then the line forms.
  const seats = Array.from({ length: Math.max(s.slots, here) }, (_, i) => (i < here ? (i < s.slots ? "in" : "wait") : "open"));
  const lo = Math.max(0, Math.floor(now.odds.findIndex((v) => v > 0.002)));
  const hi = now.odds.findLastIndex((v) => v > 0.002);
  const peak = Math.max(...now.odds);
  return (
    <main>
      <header>
        <div>
          <Back name="Full Clinic" />
          <h1 aria-live="polite">{line}</h1>
          <p className="lede">
            {saved >= 0.5
              ? `Booking exactly full leaves ${full.empty.toFixed(1)} chairs empty on a usual day. Booking ${top.booked} saves about ${dollars(saved)} a day. Someone still has to wait on ${Math.round(top.crowded * 100)} days in 100.`
              : `At these costs, booking exactly full is already the cheapest plan. It leaves ${full.empty.toFixed(1)} chairs empty on a usual day.`}
          </p>
        </div>
        <figure>
          <div
            className="seats"
            role="img"
            aria-label={`${Math.min(here, s.slots)} chairs filled, ${Math.max(0, s.slots - here)} empty, ${Math.max(0, here - s.slots)} waiting`}
            style={{ gridTemplateColumns: `repeat(${Math.ceil(Math.sqrt(seats.length))}, 1fr)` }}
          >
            {seats.map((k, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the position is the chair.
              <i key={i} className={k} />
            ))}
          </div>
          <figcaption>
            <span>{`One possible day: ${here} of ${booked} came. ${here > s.slots ? `${here - s.slots} had to wait.` : here < s.slots ? `${s.slots - here} ${s.slots - here === 1 ? "chair" : "chairs"} empty.` : "Exactly full."}`}</span>
            <button type="button" className="main" onClick={() => setSeed((n) => n + 1)}>
              Try another day
            </button>
          </figcaption>
        </figure>
      </header>
      <section className="work">
        <div>
          <h2>Your clinic</h2>
          <Slider label="Slots in a day" min={4} max={40} value={s.slots} shown={String(s.slots)} onChange={(v) => set({ slots: v, booked: null })} />
          <Slider label="Patients who miss their visit" min={0} max={50} value={s.miss} shown={`${s.miss}%`} onChange={(v) => set({ miss: v })} />
          <Slider label="Cost of an empty slot" min={0} max={500} step={10} value={s.empty} shown={dollars(s.empty)} onChange={(v) => set({ empty: v })} />
          <Slider label="Cost of squeezing someone in" min={0} max={500} step={10} value={s.over} shown={dollars(s.over)} onChange={(v) => set({ over: v })} />
        </div>
        <div>
          <h2>{`If you book ${booked}`}</h2>
          <Slider
            label="Patients booked"
            min={s.slots}
            max={s.slots * 2}
            value={booked}
            shown={booked === top.booked ? `${booked}, the cheapest` : String(booked)}
            onChange={(v) => set({ booked: v })}
          />
          <div className="odds" role="img" aria-label={`How many come: most often ${now.odds.indexOf(peak)}`}>
            {now.odds.slice(lo, hi + 1).map((v, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the position is the count.
              <div key={i} className={lo + i > s.slots ? "wait" : lo + i === s.slots ? "even" : ""}>
                <i style={{ height: `${(v / peak) * 150}px` }} />
                <span>{lo + i}</span>
              </div>
            ))}
          </div>
          <p>Bars show how likely each turnout is. Yellow bars are days with more people than chairs.</p>
          <dl>
            <div>
              <dt>Empty chairs on a usual day</dt>
              <dd>{now.empty.toFixed(1)}</dd>
            </div>
            <div>
              <dt>Chance that someone waits</dt>
              <dd>{`${Math.round(now.crowded * 100)}%`}</dd>
            </div>
            <div>
              <dt>Expected cost a day</dt>
              <dd>{dollars(now.cost)}</dd>
            </div>
          </dl>
          <div className="row">
            <button
              type="button"
              className="main"
              onClick={() =>
                copy(
                  `${line} With ${s.miss}% missing their visit, that costs about ${dollars(top.cost)} a day, against ${dollars(full.cost)} when booked exactly full. Someone would wait on ${Math.round(top.crowded * 100)} in 100 days.`,
                  "Summary copied",
                )
              }
            >
              Copy the summary
            </button>
            <button type="button" onClick={() => copy(link(), "Link copied")}>
              Copy a link
            </button>
            <span role="status">{said}</span>
          </div>
        </div>
      </section>
      <Foot>
        This treats every patient as equally likely to come and every visit as the same length. It sets one number for the whole day on purpose. Double booking
        the people a model expects to miss puts the longest waits on patients who already face the most barriers. The costs are sample figures.
      </Foot>
    </main>
  );
}
show(<Clinic />);
