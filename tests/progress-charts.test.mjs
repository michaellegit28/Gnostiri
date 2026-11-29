// Contract tests for the animated Progress dashboard (owner overhaul).
//
// A fitness-app read of momentum: rings, a weekly bar chart that grows, an
// accuracy line that draws itself, mastery bars that fill on scroll, and
// honest animated empty states — no blank cards, no fabricated data.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

const DASH = "src/components/progress/ProgressDashboard.tsx";
const BARS = "src/components/progress/ActivityBars.tsx";
const TREND = "src/components/progress/AccuracyTrend.tsx";
const MASTERY = "src/components/progress/TopicMasteryBar.tsx";
const API = "src/app/api/progress/dashboard/route.ts";
const CSS = "src/app/globals.css";

test("the API feeds the charts honest, lane-scoped data", () => {
  const src = q(API);
  assert.match(src, /const dailyMinutes =/, "seven days of minutes");
  assert.match(src, /const accuracyTrend =/, "and the last ten accuracies");
  assert.match(src, /domain: targetDomain/, "both scoped to the requested lane");
  assert.match(src, /Math\.round\(attempt\.durationSeconds \/ 60\)/, "minutes come from real attempt durations");
});

test("the weekly chart grows on load and ghosts honestly when empty", () => {
  const src = q(BARS);
  assert.match(src, /animation: "gn-bar-rise 700ms/, "bars rise with a staggered delay");
  assert.match(src, /const empty = total === 0;/, "an empty week is detected, not faked");
  assert.match(src, /motion-safe:animate-bounce/, "ghost bars bounce gently");
  assert.match(src, /Start studying to build your graph/, "with one CTA, not a blank card");
  assert.match(src, /aria-label=\{`Study minutes per day this week/, "and an accessible summary of the real numbers");
});

test("the accuracy line draws itself and placeholders when there is too little data", () => {
  const src = q(TREND);
  assert.match(src, /strokeDasharray: 1000/, "the line draws itself in");
  assert.match(src, /animation: "gn-line-draw 1100ms/, "via a keyframe");
  assert.match(src, /const ready = points\.length >= 2;/, "two points minimum — no line from one dot");
  assert.match(src, /Your accuracy trend will appear here after your first quiz\./, "the placeholder is honest and inviting");
  assert.match(src, /aria-label=\{`Accuracy over your last/, "and the real numbers are announced");
});

test("mastery bars are colour-coded and fill on scroll into view", () => {
  const src = q(MASTERY);
  assert.match(src, /pct >= 85 \? "bg-success" : pct < 60 \? "bg-warning"/, "green at 85+, orange below 60");
  assert.match(src, /IntersectionObserver/, "the fill waits for the row to scroll in");
  assert.match(src, /transform: filled \? "scaleX\(1\)" : "scaleX\(0\)"/, "and fills from the left");
});

test("the dashboard has no school-type toggle, no plan card, and a first-quiz CTA", () => {
  const src = q(DASH);
  assert.doesNotMatch(src, /setActiveTab|LearningDomainControls/, "no toggle on Progress");
  assert.doesNotMatch(src, /studyPlan/, "no Today's plan card");
  assert.match(src, /Take your first quiz/, "an attemptless account gets one engaging CTA");
  assert.match(src, /href="\/practice"/, "pointing straight at practice");
  assert.match(src, /Take a practice quiz to find your weak spots/, "and the weak-topics card gets its own CTA when empty");
});

test("the chart motion is defined globally and collapses for reduced motion", () => {
  const css = q(CSS);
  assert.match(css, /@keyframes gn-bar-rise/, "the bar rise is defined");
  assert.match(css, /@keyframes gn-line-draw/, "the line draw is defined");
  assert.match(css, /@keyframes gn-fade-in/, "and the fade");
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]{0,220}animation-duration: 0\.01ms !important/, "all of it collapses under reduced motion");
});

test("gamification is demoted and achievements scroll horizontally", () => {
  const page = q("src/app/progress/page.tsx");
  assert.ok(page.indexOf("Ranking & achievements") > page.indexOf("<ProgressDashboard"), "ranking + achievements sit below the dashboard");
  const achievements = q("src/components/dashboard/RecentAchievements.tsx");
  assert.match(achievements, /snap-x snap-mandatory gap-3 overflow-x-auto/, "achievements are a horizontal snap-scroll row");
  assert.match(achievements, /flex w-40 shrink-0 snap-start flex-col/, "of compact badge cards");
});