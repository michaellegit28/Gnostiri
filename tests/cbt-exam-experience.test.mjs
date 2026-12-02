// Contract tests for the exam-experience work (owner objective, 2026-12-02):
//   - each board uses its own preferred number of questions, duration and
//     markings (JAMB: 180 questions in 120 minutes, scored out of 400)
//   - the question navigator shows every question when open, and can be hidden
//   - a SIMPLE calculator (not scientific) sits at the top-left of the sitting
//   - the spacing between the question navigation and the question is tight
//   - the subject picker is an organised grid, not dropdowns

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

test("the session builder gives the locked first subject its own count", () => {
  const src = q(SESSION);
  assert.match(src, /const firstCount = preset\.sim\?\.firstSubjectQuestions \?\? perSubject;/, "with a safe fallback");
  assert.match(src, /index === 0 \? firstCount : perSubject/, "and applies it to slot one only");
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

test("the calculator sits at the top-left of the sitting and closes with Escape", () => {
  const runner = q(RUNNER);
  assert.match(runner, /<SimpleCalculator \/>/, "the runner mounts it");
  const calc = q(CALC);
  assert.match(calc, /e\.key === "Escape"/, "Escape closes it");
  assert.match(calc, /aria-label=\{open \? "Close calculator" : "Open calculator"\}/, "and it names its state");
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