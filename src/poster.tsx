import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import "@fontsource-variable/archivo";
import fontFile from "@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2?url";
import "./base.css";
import "./poster.css";
import { compose, H, LAYOUTS, type Measure, PALETTES, type Palette, review, type Sheet, W } from "./poster-math";
import { Back, Choice, Foot, save, show, useSaid, useSettings } from "./ui";

const words = z.string().max(90);
const Schema = z.object({
  title: words,
  line: words,
  when: words,
  where: words,
  layout: z.enum(LAYOUTS),
  palette: z.enum(PALETTES.map((p) => p.name) as [string, ...string[]]),
  seed: z.number().int().min(1).max(9999),
});
type Settings = z.infer<typeof Schema>;
const START: Settings = {
  title: "Night school for curious people",
  line: "Six free evenings",
  when: "Thursdays, 7 p.m.",
  where: "The old print hall",
  layout: "Tilt",
  palette: "Signal",
  seed: 3,
};
const FONT = "Archivo Variable";

const pen = document.createElement("canvas").getContext("2d");
const measure: Measure = (text, size, weight) => {
  if (!pen) return text.length * size * 0.56;
  pen.font = `${weight} 100px "${FONT}", sans-serif`;
  pen.letterSpacing = "-3px";
  return (pen.measureText(text).width * size) / 100;
};
const safe = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
function svg(s: Sheet, p: Palette, face = ""): string {
  const inside = [
    ...s.shapes.map((x) => `<path d="${x.d}" fill="${x.fill}"/>`),
    ...s.texts.map(
      (t) =>
        `<text x="${t.x}" y="${t.y}" font-size="${t.size}" font-weight="${t.weight}" letter-spacing="${-0.03 * t.size}" fill="${t.fill}">${safe(t.text)}</text>`,
    ),
  ].join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}" font-family="'${FONT}', sans-serif">${face}<rect width="${W}" height="${H}" fill="${p.ground}"/><g transform="rotate(${s.turn} ${W / 2} ${H / 2})">${inside}</g></svg>`;
}
/** The saved file carries its own typeface, so it looks the same on a computer that does not have it. */
async function standalone(s: Sheet, p: Palette): Promise<string> {
  const bytes = new Uint8Array(await (await fetch(fontFile)).arrayBuffer());
  let raw = "";
  for (const b of bytes) raw += String.fromCharCode(b);
  return svg(s, p, `<style>@font-face{font-family:'${FONT}';font-weight:100 900;src:url(data:font/woff2;base64,${btoa(raw)})}</style>`);
}

function Poster() {
  const [s, set, link] = useSettings(Schema, START);
  const { said, setSaid, copy } = useSaid();
  const [ready, setReady] = useState(false);
  // Widths are wrong until the typeface arrives, so the poster is drawn again when it does.
  useEffect(() => {
    Promise.all([document.fonts.load(`900 40px "${FONT}"`), document.fonts.load(`700 40px "${FONT}"`)]).finally(() => setReady(true));
  }, []);
  const p = PALETTES.find((x) => x.name === s.palette) ?? (PALETTES[0] as Palette);
  // biome-ignore lint/correctness/useExhaustiveDependencies: "ready" stands for the typeface that measure() reads.
  const sheet = useMemo(() => compose(s, s.layout, p, s.seed, measure), [s, p, ready]);
  const r = review(sheet);
  const far = Math.round(r.title);
  const line = !s.title.trim() ? "Write a title to start." : `This title reads from ${far} meters away.`;
  const checks: [string, string, boolean][] = [
    ["Small print reads from", `${r.small.toFixed(1)} m`, r.small >= 2],
    ["Title against small print", `${r.ratio.toFixed(1)} times`, r.ratio >= 2.5],
    ["Contrast", `${r.contrast.toFixed(1)} to 1`, r.contrast >= 4.5],
  ];
  const png = async () => {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(await standalone(sheet, p))}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = W * 6;
    c.height = H * 6;
    c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob((b) => {
      if (b) save("poster.png", b, "image/png");
      setSaid(b ? "Picture saved" : "Your browser could not make the picture");
    });
  };
  const field = (k: "title" | "line" | "when" | "where", label: string) => (
    <label className="field">
      <span>{label}</span>
      <input type="text" value={s[k]} maxLength={90} onChange={(e) => set({ [k]: e.target.value })} />
    </label>
  );
  return (
    <main>
      <section className="wall">
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: svg() escapes every word the user types. */}
        <div className="sheet" role="img" aria-label={`Poster: ${s.title}`} dangerouslySetInnerHTML={{ __html: svg(sheet, p) }} />
      </section>
      <section className="desk">
        <Back name="Print Shop" />
        <h1 aria-live="polite">{line}</h1>
        <div className="fields">
          {field("title", "Title")}
          {field("line", "Second line")}
          {field("when", "When")}
          {field("where", "Where")}
        </div>
        <Choice label="Layout" options={LAYOUTS} value={s.layout} onPick={(v) => set({ layout: v })} />
        <Choice
          label="Colors"
          options={PALETTES.map((x) => x.name)}
          value={s.palette}
          onPick={(v) => set({ palette: v })}
          swatch={(v) => {
            const q = PALETTES.find((x) => x.name === v);
            return (
              <i className="chips" aria-hidden="true">
                {q && [q.ground, q.shapes[0], q.shapes[1]].map((c, i) => <u key={c + String(i)} style={{ background: c }} />)}
              </i>
            );
          }}
        />
        <div className="row">
          <button type="button" className="main" onClick={() => set({ seed: (s.seed % 9999) + 1 })}>
            Shuffle the shapes
          </button>
          <button
            type="button"
            onClick={async () => {
              save("poster.svg", await standalone(sheet, p), "image/svg+xml");
              setSaid("SVG saved");
            }}
          >
            Save for print (SVG)
          </button>
          <button type="button" onClick={png}>
            Save a picture (PNG)
          </button>
          <button type="button" onClick={() => copy(link(), "Link copied")}>
            Copy a link
          </button>
          <span role="status">{said}</span>
        </div>
        <dl>
          {checks.map(([k, v, ok]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>
                {v}
                <em>{ok ? "Pass" : "Too low"}</em>
              </dd>
            </div>
          ))}
        </dl>
        <Foot>
          The sheet is A2, 420 by 594 mm. Reading distance is where a capital letter fills a quarter of a degree, about three times the smallest size sharp eyes
          can make out. Contrast follows WCAG and compares the words with the color of the sheet.
        </Foot>
      </section>
    </main>
  );
}
show(<Poster />);
