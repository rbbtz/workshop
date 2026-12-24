import { type ReactNode, StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { z } from "zod";

export function Slider(p: { label: string; min: number; max: number; step?: number; value: number; shown: string; onChange: (v: number) => void }) {
  return (
    <label className="slider">
      <span>{p.label}</span>
      <b>{p.shown}</b>
      <input type="range" min={p.min} max={p.max} step={p.step ?? 1} value={p.value} onChange={(e) => p.onChange(Number(e.target.value))} />
    </label>
  );
}
export function Choice<T extends string>(p: { label: string; options: readonly T[]; value: T | null; onPick: (v: T) => void; swatch?: (v: T) => ReactNode }) {
  return (
    <fieldset className="choice">
      <legend>{p.label}</legend>
      {p.options.map((o) => (
        <button key={o} type="button" aria-pressed={o === p.value} onClick={() => p.onPick(o)}>
          {p.swatch?.(o)}
          {o}
        </button>
      ))}
    </fieldset>
  );
}
/** Starts from the link if it holds valid settings, and ignores it if it does not. */
export function useSettings<T extends object>(schema: z.ZodType<T>, start: T) {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = decodeURIComponent(location.hash.slice(1));
      return raw ? schema.parse({ ...start, ...JSON.parse(raw) }) : start;
    } catch {
      return start;
    }
  });
  const link = () => `${location.href.split("#")[0]}#${encodeURIComponent(JSON.stringify(state))}`;
  return [state, (patch: Partial<T>) => setState((s) => ({ ...s, ...patch })), link] as const;
}
/** A short message that clears itself, and a copy button that reports what happened. */
export function useSaid() {
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid(""), 3500);
    return () => clearTimeout(t);
  }, [said]);
  const copy = async (text: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setSaid(ok);
    } catch {
      setSaid("Your browser blocked copying");
    }
  };
  return { said, setSaid, copy };
}
export function save(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const dollars = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

export function Back({ name }: { name: string }) {
  return (
    <p className="back">
      <a href="./index.html">Workshop</a>
      <span>{name}</span>
    </p>
  );
}
export function Foot({ children }: { children: ReactNode }) {
  return (
    <footer>
      <p>{children}</p>
      <p>
        By <a href="https://github.com/rbbtz">Rob Betz</a>. <a href="https://github.com/rbbtz/workshop">See the code</a>.
      </p>
    </footer>
  );
}
export function show(page: ReactNode) {
  createRoot(document.getElementById("root") as HTMLElement).render(<StrictMode>{page}</StrictMode>);
}
