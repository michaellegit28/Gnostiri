// Premium/tactile design-system contracts.
//
// The owner directive was not "add glass and gradients everywhere": cards are
// layered paper, glassmorphism is reserved for the navbar and modals, and every
// motion effect is silenced by OS/motion/Lite preferences. These are source
// contracts so the system cannot quietly regress into either direction.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("../", import.meta.url).pathname;
const read = (p) => readFileSync(`${ROOT}${p}`, "utf8");

const CSS = read("src/app/globals.css");
const SHELL = read("src/components/chrome/AppShell.tsx");
const STUDY_GRID = read("src/components/study/StudyGrid.tsx");
const PRACTICE_GRID = read("src/components/practice/PracticeGrid.tsx");
const STUDY_PAGE = read("src/app/study/page.tsx");
const PRACTICE_PAGE = read("src/app/practice/page.tsx");

test("the background is a dark mesh ground with a faint grain overlay", () => {
  assert.match(CSS, /body::before/, "the second mesh layer exists");
  assert.match(CSS, /body::after/, "the grain overlay exists");
  assert.match(CSS, /mix-blend-mode: soft-light/);
  assert.match(CSS, /data:image\/svg\+xml/, "grain is an inline SVG, not a bitmap");
  assert.match(CSS, /html\.solid-bg body::before[\s\S]*?display: none !important/, "solid background still clears the ground");
});

test("cards use a top-light 1px edge and multi-layered shadows — not glass", () => {
  assert.match(CSS, /\.gn-card\s*\{[\s\S]*?position: relative/);
  assert.match(CSS, /\.gn-card::before\s*\{[\s\S]*?padding: 1px/);
  assert.match(CSS, /\.gn-card::before\s*\{[\s\S]*?mask-composite: exclude/);
  assert.match(CSS, /--card-shadow: 0 1px 1px[^;]*0 8px 20px[^;]*0 22px 60px/, "dark card shadows are layered");
  // Cards must NOT get glass: the study/practice card recipes use gn-card.
  assert.match(STUDY_GRID, /gn-card/);
  assert.match(PRACTICE_GRID, /gn-card/);
  assert.doesNotMatch(STUDY_GRID, /gn-glass/);
  assert.doesNotMatch(PRACTICE_GRID, /gn-glass/);
});

test("glassmorphism is reserved for the navbar and modals", () => {
  // Overhaul v1 removed the header/sidebar/drawer. The menu button, menu
  // popover, command palette card and bottom nav are the gn-glass consumers.
  const glassCount = [...SHELL.matchAll(/gn-glass/g)].length;
  assert.ok(glassCount >= 4, `expected the shell chrome to use gn-glass (got ${glassCount})`);
  // The shell must not use ad-hoc backdrop-blur on ordinary cards.
  assert.doesNotMatch(SHELL, /bg-surface\/95 backdrop-blur/);
});

test("buttons are tactile and motion is silenced for every preference", () => {
  assert.match(CSS, /button:not\(:disabled\):active[\s\S]*?transform: scale\(0\.97\)/);
  assert.match(CSS, /@media \(prefers-reduced-motion: no-preference\)/);
  assert.match(CSS, /html\.reduce-motion button:not\(:disabled\):active[\s\S]*?transform: none !important/);
  assert.match(CSS, /html\.lite-mode button:not\(:disabled\):active[\s\S]*?transform: none !important/);
});

test("lists and hero titles carry the requested motion and type", () => {
  assert.match(CSS, /@keyframes gn-fade-up/);
  assert.match(CSS, /\.gn-stagger > \* \{\s*animation: gn-fade-up/);
  assert.match(STUDY_GRID, /gn-stagger/);
  assert.match(PRACTICE_GRID, /gn-stagger/);
  assert.match(CSS, /\.gn-title-gradient/);
  assert.match(STUDY_PAGE, /gn-title-gradient/);
  assert.match(PRACTICE_PAGE, /gn-title-gradient/);
});
test("a disabled primary CTA uses the disabled INK, not the disabled GREY", () => {
  // The trap, measured on the live site in Chromium: fading a filled CTA with
  // opacity crushes its ink, so the label disappears. Dropping the accent for
  // --surface-2 fixes the fill — but pairing it with --text-disabled collapses
  // the label again, because that token is tuned for --bg and --surface-2 is the
  // ELEVATED surface. Measured on --surface-2, per theme:
  //
  //   theme            --text-disabled   --text-muted
  //   midnight-scholar      1.82            5.07
  //   paper-white           2.34            6.92
  //   solarized-dark        1.91            4.81
  //   scholar-gold          1.82            5.07
  //   gold-leaf             2.34            6.92
  //   cool-slate            2.08            6.15
  //
  // --text-disabled fails 4.5:1 in ALL SIX and is worse than the original bug in
  // four. --text-muted clears 4.5:1 in all six, worst case 4.81.
  const rule = CSS.match(/button\.bg-primary:disabled\s*\{[^}]*\}/);
  assert.ok(rule, "the disabled primary rule exists");
  assert.match(rule[0], /background-color:\s*rgb\(var\(--surface-2\)\)/, "it drops the accent fill");
  assert.match(rule[0], /color:\s*rgb\(var\(--text-muted\)\)/, "and inks the label with the muted step");
  assert.doesNotMatch(rule[0], /--text-disabled/, "never the grey that fails on an elevated surface");
});
