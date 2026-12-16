// The accent phrase must be FITTED to the words, not to a rectangle.
//
// This file pins the wiring that the unit tests in gradient-ribbon.test.mjs
// cannot see: that the component really lays the words on the shared axis,
// that each word carries its own slice, and that the ribbon obeys the app's
// OWN motion switches — not just the operating system's.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");

const COMPONENT = read("src/components/bits/GradientText.tsx");
const MOTION = read("src/lib/motion.ts");
const RIBBON = read("src/lib/gradient-ribbon.ts");

test("the ribbon is laid on a shared axis, not painted across a box", () => {
  assert.match(COMPONENT, /planRibbon/, "the component plans the axis");
  assert.match(COMPONENT, /--gt-v/, "the axis length is published as --gt-v");
  assert.match(COMPONENT, /--gt-x/, "each word publishes its offset as --gt-x");
  assert.match(COMPONENT, /background-size:var\(--gt-v\)/, "the ramp is sized to the whole axis");
  assert.match(
    COMPONENT,
    /background-position-x:calc\(-1\*\(var\(--gt-x\)\+var\(--gt-d\)\)\)/,
    "each word is positioned by its own offset plus the shared drift"
  );
});

test("each word of the phrase is its own slice", () => {
  assert.match(COMPONENT, /data-gt-word/, "words are marked so they can be measured");
  assert.match(COMPONENT, /split\(/, "a plain-string phrase is split into words");
  assert.match(COMPONENT, /data-gt-space/, "the space between two words is measured, not guessed");
});

test("the root stays an inline-flex, so the phrase breaks exactly as it used to", () => {
  // Regression guard. Slicing per word tempts you to make the root a plain
  // inline or `display: contents`, and BOTH change the layout: a plain inline
  // lets the phrase break at the parent's line width (which stranded "Prove"
  // on its own line at 1440px), and `display: contents` drops the box whose
  // baseline anchors the phrase to the heading. The root must stay an
  // inline-flex that wraps between the words.
  assert.match(COMPONENT, /inline-flex/, "the root is still an inline-flex");
  assert.match(COMPONENT, /flex-wrap/, "and it wraps between the words");
  assert.match(COMPONENT, /column-gap:var\(--gt-gap/, "the measured space is the flex gap");
  assert.match(COMPONENT, /items-center/, "and the words keep their baseline");
});

test("the ribbon obeys the app's own motion switches, not just the OS", () => {
  for (const cls of ["reduce-motion", "lite-mode", "lite"]) {
    assert.match(
      COMPONENT,
      new RegExp(`classList\\.contains\\(["']${cls}["']\\)`),
      `GradientText honours html.${cls}`
    );
  }
  assert.match(
    COMPONENT,
    /prefers-reduced-motion: reduce/,
    "and the OS setting"
  );
});

test("with motion off, no animation frame is scheduled at all", () => {
  // The old version kept a requestAnimationFrame loop alive and merely froze
  // the clock. A still ribbon must not ask for frames.
  assert.match(
    COMPONENT,
    /if \(!motionOK \|\| motionBlocked\(\)\) \{\s*paint\(0\);\s*return undefined;/,
    "the effect returns before scheduling a frame when motion is off"
  );
});

test("useMotionOK honours every app switch, not only Lite Mode", () => {
  for (const cls of ["reduce-motion", "lite-mode", "lite"]) {
    assert.match(
      MOTION,
      new RegExp(`classList\\.contains\\(["']${cls}["']\\)`),
      `useMotionOK honours html.${cls}`
    );
  }
});

test("the drift moves every slice by the same amount, so the colours stay in step", () => {
  assert.match(RIBBON, /export function sliceCoverage/, "the coverage helper is exported");
  assert.match(
    RIBBON,
    /from: slice\.offset \+ d,\s*to: slice\.offset \+ slice\.width \+ d,/,
    "coverage is the slice offset plus the same drift for every word"
  );
});

test("the sweep runs on time since mount, not on the page's time origin", () => {
  // The frame timestamp is absolute (milliseconds since the page's time
  // origin). Keying the sweep to it means a slow load starts the ribbon
  // halfway through its sweep, and scrolling it into view later picks up an
  // arbitrary phase. The sweep has to start when the component starts.
  assert.match(COMPONENT, /elapsed \+= dt/, "the elapsed time is accumulated");
  assert.match(COMPONENT, /const cycle = elapsed \/ speed/, "and the cycle is built from it");
  assert.doesNotMatch(COMPONENT, /now \/ 1000 \/ speed/, "not from the raw frame timestamp");
});

test("the fill is still real text, clipped to the glyphs", () => {
  assert.match(COMPONENT, /bg-clip-text/, "the fill is clipped to the glyphs, not an <img>");
  assert.match(COMPONENT, /data-gt-word[^>]*>\s*\{word\}/, "the words are real DOM text");
});
