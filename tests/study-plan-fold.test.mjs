// Contract tests for the study-plan fold.
//
// There is one plan page now: the manual builder folded into the canonical
// Study plan surface (/study-plan), /battle-plan 308s there now that Battle
// Plan is renamed, and the folded form is lane-scoped by the session (no
// domain selector — lane switches live only in the menu and Settings).

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

test("/battle-plan redirects to the canonical Study plan surface", () => {
  // A route-level redirect: an in-page redirect() renders inside the streaming
  // shell and never emits the HTTP status, so non-JS clients and direct hits
  // would get a blank 200. next.config is the mechanism that actually 308s.
  const config = q("next.config.mjs");
  assert.match(config, /source: "\/battle-plan", destination: "\/study-plan", permanent: true/, "the config redirects old links to the one plan page");
  const page = q("src/app/battle-plan/page.tsx");
  assert.match(page, /permanentRedirect\("\/study-plan"\)/, "and the page itself still redirects as a fallback");
  assert.doesNotMatch(page, /^["']use client["']/m, "the fallback is server-side");
});

test("the canonical Study plan page carries the folded manual builder", () => {
  const page = q("src/app/study-plan/page.tsx");
  assert.match(page, /<ManualPlanForm \/>/, "the manual builder lives on the one plan page");
});

test("the folded form is lane-scoped by the session — no domain selector", () => {
  const src = q("src/components/study-plan/ManualPlanForm.tsx");
  assert.match(src, /^["']use client["']/m, "the interactive form is a client component");
  assert.match(src, /useDomain\(\)/, "it reads the session lane");
  assert.match(src, /const lane = learningDomain \?\? DEFAULT_LEARNING_DOMAIN/, "and falls back to the default lane");
  assert.doesNotMatch(src, /<select[\s\S]{0,200}university/, "no domain picker — no second lane switch");
  assert.match(src, /domain: lane/, "the plan is written for the session's lane");
  assert.match(src, /\/api\/study-plans/, "through the same plan API");
});

test("no links to the folded plan route remain anywhere", () => {
  const home = q("src/app/page.tsx");
  assert.doesNotMatch(home, /href="\/battle-plan"/, "Home points at no legacy plan route");
  // Home's plan access lives in the hero and the week strip (which each carry
  // their own link) — Home itself adds no third door to the same destination.
  assert.doesNotMatch(home, /href="\/study-plan"/, "and no orphan duplicate either");
  const dash = q("src/components/progress/ProgressDashboard.tsx");
  assert.doesNotMatch(dash, /study-plan/, "and Progress carries no plan card at all");
});

test("the folded form meets the a11y floor (labelled controls, 44px targets, visible focus, live states)", () => {
  const src = q("src/components/study-plan/ManualPlanForm.tsx");
  assert.match(src, /min-h-\[44px\]/, "interactive targets clear the 44px floor");
  assert.match(src, /focus-visible:ring/, "keyboard focus is always visible");
  assert.match(src, /role="alert"/, "failures are announced");
  assert.match(src, /role="status"/, "and so is the save confirmation");
});