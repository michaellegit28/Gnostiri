"use client";

import { useEffect, useState } from "react";

/**
 * Reading & display preferences — device-local (same pattern as theme /
 * reduce-motion): text scale, density. Applied immediately AND pre-paint on
 * the next load via the layout bootstrap (gnostiri.text-scale / gnostiri.density).
 * Compact density never shrinks tap targets — the CSS only steps card padding.
 */
const TEXT_SCALES = [
  { value: "100", label: "100%" },
  { value: "112", label: "112%" },
  { value: "125", label: "125%" },
] as const;

const DENSITIES = [
  { value: "comfortable", label: "Comfortable" },
  { value: "compact", label: "Compact" },
] as const;

export default function ReadingPrefs() {
  const [textScale, setTextScale] = useState<string>("100");
  const [density, setDensity] = useState<string>("comfortable");

  useEffect(() => {
    const root = document.documentElement;
    const ts = localStorage.getItem("gnostiri.text-scale");
    const dn = localStorage.getItem("gnostiri.density");
    setTextScale(ts === "112" || ts === "125" ? ts : "100");
    setDensity(dn === "compact" ? "compact" : "comfortable");
    // Reflect whatever is stored, in case another tab changed it.
    if (ts === "112" || ts === "125") root.setAttribute("data-text-scale", ts); else root.removeAttribute("data-text-scale");
    if (dn === "compact") root.setAttribute("data-density", "compact"); else root.removeAttribute("data-density");
  }, []);

  function pickTextScale(value: string) {
    setTextScale(value);
    localStorage.setItem("gnostiri.text-scale", value);
    if (value === "100") document.documentElement.removeAttribute("data-text-scale");
    else document.documentElement.setAttribute("data-text-scale", value);
  }

  function pickDensity(value: string) {
    setDensity(value);
    localStorage.setItem("gnostiri.density", value);
    if (value === "compact") document.documentElement.setAttribute("data-density", "compact");
    else document.documentElement.removeAttribute("data-density");
  }

  return (
    <div className="space-y-4">
      <section aria-labelledby="text-scale-settings" className="rounded-2xl border border-line bg-surface/40 p-5">
        <h3 id="text-scale-settings" className="font-semibold text-slate-100">Text size</h3>
        <p className="mt-1 text-xs text-muted">Scales the whole interface. Stored on this device.</p>
        <div role="radiogroup" aria-label="Text size" className="mt-3 flex flex-wrap gap-2">
          {TEXT_SCALES.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={textScale === opt.value}
              onClick={() => pickTextScale(opt.value)}
              className={`min-h-[44px] rounded-xl border px-4 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                textScale === opt.value
                  ? "border-primary bg-primary/15 text-slate-100"
                  : "border-line bg-surface/60 text-muted hover:border-primary/50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="density-settings" className="rounded-2xl border border-line bg-surface/40 p-5">
        <h3 id="density-settings" className="font-semibold text-slate-100">Density</h3>
        <p className="mt-1 text-xs text-muted">Compact tightens card padding only — buttons stay full-size for touch.</p>
        <div role="radiogroup" aria-label="Density" className="mt-3 flex flex-wrap gap-2">
          {DENSITIES.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={density === opt.value}
              onClick={() => pickDensity(opt.value)}
              className={`min-h-[44px] rounded-xl border px-4 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                density === opt.value
                  ? "border-primary bg-primary/15 text-slate-100"
                  : "border-line bg-surface/60 text-muted hover:border-primary/50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
