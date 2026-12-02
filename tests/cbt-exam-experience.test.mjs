// Contract tests for the exam-experience work (owner objective, 2026-12-02):
//   - each board uses its own preferred number of questions, duration and
//     markings (JAMB: 180 questions in 120 minutes, scored out of 400)
//   - the question navigator shows every question when open, and can be hidden
//   - a SIMPLE calculator (not scientific) sits at the top-right of the sitting
//   - the spacing between the question navigation and the question is tight
//   - the subject picker is an organised grid, not dropdowns
//   - the subjects the candidate actually CLICKS are the subjects rendered —
//     the session builder never silently substitutes the board's own ordering

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");
const CONFIG = "src/lib/cbt/config.ts";
const SESSION = "src/lib/cbt/session.ts";
const RUNNER = "src/components/cbt/ExamRunner.tsx";
const STEP2 = "src/components/cbt/Step2Client.tsx";
const CALC = "src/components/exam/SimpleCalculator.tsx";

test("the JAMB preset is board-true: 180 questions, 120 minutes, 400 marks", () => {
  const src = q(CONFIG);
  assert.match(src, /firstSubjectQuestions: 60/, "Use of English carries its own 60-question count");
  assert.match(src, /questionsPerSubject: 40/, "the other subjects are 40 each");
  assert.match(src, /durationMinutes: 120/, "the sitting is 120 minutes");
  assert.match(src, /maxTotal: 400/, "scored out of 400, as the board scales it");
  assert.doesNotMatch(src, /questionsPerSubject: 40, durationMinutes: 60/, "the 160-in-60 shape is gone");
});

test("the session builder gives the locked first subject its own count — in a simulation only", () => {
  const src = q(SESSION);
  assert.match(src, /const firstCount = mode === "simulation" \? \(preset\.sim\?\.firstSubjectQuestions \?\? perSubject\) : perSubject;/, "with a safe fallback");
  assert.match(src, /index === 0 \? firstCount : perSubject/, "and applies it to slot one only");
  // the regression that started this: a practice sitting gave slot one the
  // board's 60-question count and the others the chosen count
  assert.doesNotMatch(src, /const firstCount = preset\.sim\?\.firstSubjectQuestions \?\? perSubject;/, "the 60-question count never leaks into practice");
});

test("a simulation renders the subjects the candidate actually clicked", () => {
  const src = q(SESSION);
  // the clicked ids are collected into the paper, validated against the board
  assert.match(src, /const requested = subjects\s*\n?\s*\.filter\(\(s\) => all\.some\(\(x\) => x\.topicId === s\)\)/, "only ids the board actually has");
  assert.match(src, /for \(const id of requested\) if \(!chosen\.includes\(id\)\) chosen\.push\(id\);/, "and they are put in the paper");
  // the board's own ordering is only a fallback for a bare call — the auto-fill
  // loop must sit INSIDE that guard, never before the candidate's picks
  assert.match(src, /if \(requested\.length === 0\) \{[\s\S]{0,240}for \(const s of all\)/, "the board's ordering is a fallback, not a substitute");
  // and a practice sitting is exactly the picks, uniform in length
  assert.match(src, /chosen\.push\(\.\.\.requested\);/, "practice serves the clicked subjects, nothing else");
});

test("the navigator shows EVERY question when open, and can be hidden", () => {
  const src = q(RUNNER);
  assert.match(src, /aria-label="Question grid"/, "the grid is labelled");
  assert.doesNotMatch(src, /max-h-28[\s\S]{0,80}overflow-y-auto/, "the grid is not height-clipped");
  assert.match(src, /setGridOpen\(\(v\) => !v\)/, "the show/hide control exists");
  assert.match(src, /aria-expanded=\{gridOpen\}/, "and announces its state");
  assert.match(src, /\{gridOpen \? "Hide" : "Show"\}/, "with an explicit Hide affordance");
});

test("the calculator is simple — no scientific keys anywhere", () => {
  const src = q(CALC);
  // word-bounded: "log" must not match "dialog", "exp" must not match "expect"
  for (const banned of ["sin", "cos", "tan", "log", "ln", "sqrt", "π", "exp"]) {
    // whole word on both sides, so "log" cannot match inside "dialog" and
    // "exp" cannot match inside "expect"
    assert.doesNotMatch(src, new RegExp(`\\b${banned}\\b`, "i"), `no ${banned} — it is a plain four-function calculator`);
  }
  for (const symbol of ["√", "x²", "^", "%"]) {
    assert.ok(!src.includes(symbol), `no ${symbol} — it is a plain four-function calculator`);
  }
  for (const needed of ['"7"', '"+"', '"-"', '"×"', '"÷"', '"C"', 'aria-label="equals"']) {
    assert.ok(src.includes(needed), `the calculator carries ${needed}`);
  }
});

test("the calculator sits at the top-right of the sitting and closes with Escape", () => {
  const runner = q(RUNNER);
  assert.match(runner, /<SimpleCalculator \/>/, "the runner mounts it");
  // it sits AFTER the subject tabs and the countdown, i.e. the header's right
  const mount = runner.indexOf("<SimpleCalculator />");
  assert.ok(mount > runner.indexOf('role="timer"'), "the calculator is to the right of the countdown");
  assert.match(runner, /the simple calculator lives at the top-right of the sitting/, "and the code says so");
  const calc = q(CALC);
  assert.match(calc, /e\.key === "Escape"/, "Escape closes it");
  assert.match(calc, /aria-label=\{open \? "Close calculator" : "Open calculator"\}/, "and it names its state");
  // the panel opens toward the question (leftwards from the right edge) and
  // is OPAQUE — a see-through calculator over a live question is unreadable
  assert.match(calc, /absolute right-0 top-full/, "the panel aligns to the button's right edge");
  assert.match(calc, /border border-line bg-bg p-3/, "with a solid background");
  assert.doesNotMatch(calc, /backdrop-blur/, "no translucency over the question");
});

test("the picker serves exactly the subjects clicked, in both modes", () => {
  const src = q(STEP2);
  // in practice every subject is fair game — English included, and never
  // filtered out of a practice sitting by the department bands
  assert.match(src, /if \(mode === "simulation"\) return inBand;/, "a simulation keeps English pinned above the grid");
  assert.match(src, /return \[\.\.\.inBand, lockedSubject\];/, "a practice grid puts English back in the list");
  // and the URL carries the clicks, not a rebuilt list
  assert.match(src, /: \[\.\.\.picked\]\.slice\(0, maxSlots\);/, "practice carries only the picks");
  assert.match(src, /\.\.\.\(lockedSubject \? \[lockedSubject\.topicId\] : \[\]\)/, "a simulation carries the compulsory subject first");
  // a simulation must be the board's full combination before it can start
  assert.match(src, /mode === "simulation" \? chosenCount >= maxSlots : chosenCount >= 1/, "and a partial paper cannot be started");
});

test("the AI tutor never appears during a live sitting", () => {
  // integrity, not polish: an "Ask anything" panel on the exam page would hand
  // a candidate answers mid-paper
  const pill = q("src/components/chrome/TutorPill.tsx");
  assert.match(pill, /"\/cbt\/session"/, "the pill hides on the sitting route");
  // and it is still one tap away everywhere else
  assert.match(pill, /"\/study"/, "but never hidden from study");
  assert.match(pill, /"\/quiz"/, "or a quiz reader");
});

test("the question stage keeps the navigation and the question close", () => {
  const src = q(RUNNER);
  assert.match(src, /flex-1 px-4 py-3">/, "the stage padding is tight (py-3, not py-6)");
});

test("the subject picker is an organised grid with a live paper summary", () => {
  const src = q(STEP2);
  assert.match(src, /role="checkbox"/, "subjects are selectable cards, not dropdowns");
  assert.match(src, /aria-checked=\{on\}/, "with real checkbox semantics");
  assert.match(src, /chosenCount\}\/\{maxSlots\} chosen · \{totalQuestions\} questions · \{totalMinutes\} min/, "and the paper is known before it starts");
  assert.match(src, /\(compulsory\)/, "Use of English is marked compulsory");
  assert.match(src, /<Lock className="h-3\.5 w-3\.5 text-electric-text" aria-hidden \/>/, "and locked visually");
});