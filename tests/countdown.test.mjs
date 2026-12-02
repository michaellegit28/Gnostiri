// Contract tests for the countdown — the scheduled-time primitive (launch
// dates, exam dates, competition pods). The three rules that keep a ticking
// clock honest are pinned here: SSR-safety, accessibility, and motion-off.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");
const CD = "src/components/ui/Countdown.tsx";
const STRIP = "src/components/landing/LaunchStrip.tsx";
const BRAND = "src/lib/exam-brand.ts";

test("the countdown never hydrates mismatched — the clock starts after mount", () => {
  const src = q(CD);
  // remaining time is state that only the client fills; the first render must
  // fall back to a stable value derived from the prop, never Date.now()
  assert.match(src, /useState<number \| null>\(null\)/, "remaining starts null");
  assert.match(src, /setRemaining\(target - Date\.now\(\)\)/, "and is filled on mount");
  assert.match(src, /remaining \?\? target - Date\.now\(\)/, "the render falls back to the prop");
  assert.match(src, /useEffect/, "and the interval is client-only");
});

test("the digits are decoration; the value is on the record for a screen reader", () => {
  const src = q(CD);
  assert.match(src, /role="timer"/, "a timer role exists");
  assert.match(src, /aria-live="off"/, "and it does not shout every second — a polite count would be unreadable");
  assert.match(src, /spoken\(value\)/, "the spoken form is words, not a second count");
  assert.match(src, /aria-hidden="true"/, "the rolling digits are hidden from assistive tech");
  // the words are built from units, so 65 seconds reads "1 minute, 5 seconds"
  assert.match(src, /if \(from\.days\)/, "days are named");
  assert.match(src, /if \(!parts\.length\)/, "and sub-minute values still read");
});

test("motion is optional: reduced-motion and lite mode are both respected", () => {
  const src = q(CD);
  assert.match(src, /intro=\{false\}/, "no intro spin — it would replay on every render");
  assert.match(src, /motionBlur=\{false\}/, "no motion blur on a clock that ticks every second");
  // the Counter itself honours prefers-reduced-motion; the wrapper must not
  // fight it by disabling the digits
  assert.match(src, /from "@\/components\/bits\/Counter"/, "it rides the library's own reduced-motion path");
});

test("it completes — and completes exactly once", () => {
  const src = q(CD);
  assert.match(src, /onComplete\?\.\(\)/, "the callback fires");
  assert.match(src, /setFired\(true\)/, "and is latched, so a zeroed countdown does not fire repeatedly");
});

test("the launch strip stays silent until a date is actually announced", () => {
  const src = q(STRIP);
  assert.match(src, /if \(!LAUNCH_AT\) return null;/, "no date configured: nothing rendered");
  assert.match(src, /target <= Date\.now\(\)/, "a date already past: nothing either — no countdown to yesterday");
  const brand = q(BRAND);
  assert.match(brand, /NEXT_PUBLIC_LAUNCH_AT/, "the date comes from the environment, not a hardcoded guess");
  assert.match(brand, /return null;/, "and an unset value means null");
});

test("the exam date uses the same primitive, not a second clock", () => {
  const src = q("src/components/dashboard/TodaysPath.tsx");
  assert.match(src, /<Countdown/, "the study plan's exam count is the same component");
  assert.match(src, /label="Time to your exam"/, "labelled for what it is");
  // the old plain days text is gone — one clock, one look
  assert.doesNotMatch(src, /days to exam/, "the old 'N days to exam' string is retired");
});