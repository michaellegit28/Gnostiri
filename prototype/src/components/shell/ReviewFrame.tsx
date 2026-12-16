import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, Laptop, Monitor, Smartphone, Tablet } from "lucide-react";
import { Link, useRoute } from "../../lib/router";
import { useStore, type DataState } from "../../lib/store";
import { FrameContext, frameFromWidth, usePrefersReducedMotion } from "../../lib/utils";
import { destFromPath } from "./nav";

/* ─────────────────────────────────────────────────────────────────────────────
   REVIEW FRAME
   A prototype tool, not part of the product. It holds the app in a frame whose
   width decides the layout (container queries), so a reviewer can see the same
   running app at phone, tablet and desktop widths without resizing a window.
   The bar also exposes the theme and the forced data states.
   ──────────────────────────────────────────────────────────────────────────── */

type Preset = "auto" | "mobile" | "tablet" | "desktop";

const PRESETS: Record<Exclude<Preset, "auto">, { w: number; h: number; label: string; radius: number }> = {
  mobile: { w: 390, h: 844, label: "Mobile · 390 × 844", radius: 40 },
  tablet: { w: 820, h: 1180, label: "Tablet · 820 × 1180", radius: 24 },
  desktop: { w: 1280, h: 800, label: "Desktop · 1280 × 800", radius: 12 },
};

const VIEWPORTS: { id: Preset; label: string; icon: typeof Monitor }[] = [
  { id: "auto", label: "Auto", icon: Monitor },
  { id: "mobile", label: "Mobile", icon: Smartphone },
  { id: "tablet", label: "Tablet", icon: Tablet },
  { id: "desktop", label: "Desktop", icon: Laptop },
];

const DATA_STATES: { value: DataState; label: string }[] = [
  { value: "normal", label: "Normal" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
];

export function ReviewFrame({ children }: { children: ReactNode }) {
  const { state, setTheme, setDataState } = useStore();
  const route = useRoute();
  const osReduced = usePrefersReducedMotion();
  const [preset, setPreset] = useState<Preset>("auto");
  const [barOpen, setBarOpen] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState({ w: 1280, h: 800 });
  const [frameWidth, setFrameWidth] = useState(1280);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setStage({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [barOpen]);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setFrameWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const p = preset === "auto" ? null : PRESETS[preset];
  const pad = p ? 24 : 0;
  const availW = Math.max(280, stage.w - pad * 2);
  const availH = Math.max(320, stage.h - pad * 2);
  const scale = p ? Math.min(1, availW / p.w) : 1;
  const frameW = p ? p.w : availW;
  const frameH = p ? Math.min(p.h, availH) : availH;
  const frame = frameFromWidth(frameWidth);
  const dest = destFromPath(route.path) ?? "university";

  return (
    <div className="flex h-full flex-col bg-[#05070D]" style={{ height: "100dvh" }}>
      {barOpen ? (
        <div
          role="region"
          aria-label="Prototype controls"
          className="flex h-10 shrink-0 items-center gap-3 overflow-x-auto border-b border-white/10 bg-[#0B0E16] px-3 text-[12px] text-[#C9D1E3]"
        >
          <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-[#8B93A7]">Gnostiri prototype</span>

          <div role="group" aria-label="Viewport" className="flex shrink-0 items-center gap-0.5 rounded-sm border border-white/10 p-0.5">
            {VIEWPORTS.map((v) => {
              const Icon = v.icon;
              const active = preset === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPreset(v.id)}
                  className={`flex h-7 items-center gap-1.5 rounded-xs px-2 transition-colors ${
                    active ? "bg-white/15 text-white" : "text-[#A9B2C6] hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                  {v.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setTheme(state.theme === "dark" ? "light" : "dark")}
            className="h-7 shrink-0 rounded-xs border border-white/10 px-2 text-[#A9B2C6] transition-colors hover:text-white"
          >
            Theme: <span className="text-white">{state.theme === "dark" ? "Night Scholar" : "Paper"}</span>
          </button>

          <label className="flex h-7 shrink-0 items-center gap-1.5 rounded-xs border border-white/10 px-2 text-[#A9B2C6]">
            Data
            <select
              value={state.dataState}
              onChange={(e) => setDataState(e.target.value as DataState)}
              className="bg-transparent text-white focus:outline-none"
            >
              {DATA_STATES.map((d) => (
                <option key={d.value} value={d.value} className="bg-[#0B0E16]">
                  {d.label}
                </option>
              ))}
            </select>
          </label>

          <Link to="/system" className="h-7 shrink-0 rounded-xs border border-white/10 px-2 leading-7 text-[#A9B2C6] transition-colors hover:text-white">
            Design system
          </Link>

          <button
            type="button"
            onClick={() => setBarOpen(false)}
            aria-label="Collapse prototype controls"
            className="ml-auto flex h-7 shrink-0 items-center gap-1 rounded-xs px-2 text-[#8B93A7] transition-colors hover:text-white"
          >
            <ChevronUp className="h-3.5 w-3.5" aria-hidden />
            Hide
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setBarOpen(true)}
          className="flex h-[22px] shrink-0 items-center justify-center gap-1 bg-[#0B0E16] font-mono text-[10px] uppercase tracking-widest text-[#8B93A7] transition-colors hover:text-white"
        >
          Prototype
          <ChevronDown className="h-3 w-3" aria-hidden />
        </button>
      )}

      <div ref={stageRef} className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        <div style={{ width: frameW * scale, height: frameH * scale }} className="relative shrink-0">
          <div
            ref={frameRef}
            data-theme={state.theme}
            data-dest={dest}
            data-motion={state.motion === "reduce" || osReduced ? "reduced" : "full"}
            data-lite={state.lite ? "true" : "false"}
            className="@container absolute left-0 top-0 overflow-hidden bg-bg text-ink"
            style={{
              width: frameW,
              height: frameH,
              // Always a transform, never "none": it makes the frame the
              // containing block for the app's fixed-position layers, so a
              // dialog or sheet stays inside the device frame.
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              borderRadius: p ? p.radius : 0,
              boxShadow: p ? "0 0 0 1px rgba(255,255,255,0.14), 0 40px 120px rgba(0,0,0,0.6)" : undefined,
            }}
          >
            <FrameContext.Provider value={frame}>{children}</FrameContext.Provider>
          </div>
        </div>
        {p && (
          <p className="pointer-events-none absolute bottom-1.5 left-0 right-0 text-center font-mono text-[11px] text-[#8B93A7]">
            {p.label}
            {scale < 1 ? ` · shown at ${Math.round(scale * 100)}%` : ""}
          </p>
        )}
      </div>
    </div>
  );
}
