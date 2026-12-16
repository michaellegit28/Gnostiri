import { createContext, useContext, useEffect, useState } from "react";

/** True on Apple hardware, where the shortcut key is ⌘ rather than Ctrl. */
const APPLE = typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);

/** "⌘K" on a Mac, "Ctrl K" everywhere else. */
export const shortcut = (key: string) => (APPLE ? `⌘${key}` : `Ctrl ${key}`);

/** Join class names, dropping falsy values. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

/** 125 → "2:05", 3725 → "1:02:05" */
export function fmtClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const two = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${two(m)}:${two(sec)}` : `${m}:${two(sec)}`;
}

export const fmtInt = (n: number) => n.toLocaleString("en-GB");
export const plural = (n: number, one: string, many = `${one}s`) => `${fmtInt(n)} ${n === 1 ? one : many}`;
export const pct = (n: number) => `${Math.round(n)}%`;

/* ── Dates ────────────────────────────────────────────────────────────────
   Every date in the prototype is computed from the real "today", so the week
   strip, countdowns and "due" labels stay truthful whenever it is opened.     */

export const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
/** Monday of the week containing `d`. */
export const startOfWeek = (d: Date) => {
  const x = startOfDay(d);
  return addDays(x, -((x.getDay() + 6) % 7));
};
export const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
export const fmtShortDate = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
export const fmtLongDate = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const fmtMonthDay = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
export const fmtWeekday = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short" });

export function daysUntil(target: Date, from = new Date()): number {
  return Math.round((startOfDay(target).getTime() - startOfDay(from).getTime()) / 86_400_000);
}

/** The next occurrence of a fixed month/day (e.g. an annual examination date). */
export function nextAnnual(month: number, day: number, from = new Date()): Date {
  let d = new Date(from.getFullYear(), month - 1, day);
  if (d < startOfDay(from)) d = new Date(from.getFullYear() + 1, month - 1, day);
  return d;
}

export function greeting(d = new Date()): string {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/* ── The frame ────────────────────────────────────────────────────────────
   The app lives inside a frame element whose width decides the layout. These
   flags mirror the container-query breakpoints in tailwind.config.ts, measured
   in rem so they follow the user's text-size setting exactly as CSS does.      */

export const BREAKPOINTS = { tablet: 48, laptop: 64, desktop: 80 } as const;

export type Frame = {
  width: number;
  rem: number;
  isMobile: boolean;
  isTablet: boolean;
  isLaptop: boolean;
  isDesktop: boolean;
};

export const FrameContext = createContext<Frame>({
  width: 1280,
  rem: 16,
  isMobile: false,
  isTablet: true,
  isLaptop: true,
  isDesktop: true,
});

export const useFrame = () => useContext(FrameContext);

export function frameFromWidth(width: number): Frame {
  const rem = typeof getComputedStyle === "function" ? parseFloat(getComputedStyle(document.documentElement).fontSize) || 16 : 16;
  const w = width / rem;
  return {
    width,
    rem,
    isMobile: w < BREAKPOINTS.tablet,
    isTablet: w >= BREAKPOINTS.tablet,
    isLaptop: w >= BREAKPOINTS.laptop,
    isDesktop: w >= BREAKPOINTS.desktop,
  };
}

/** The OS "reduce motion" setting, live. */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** Deterministic hue for initials avatars, from a small token palette. */
export function avatarTone(name: string): string {
  const tones = ["physics", "chem", "bio", "math", "cs", "econ"];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return tones[h % tones.length];
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[parts.length - 1]?.[0] ?? "")).toUpperCase();
}
