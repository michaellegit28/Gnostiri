// Contract tests for the AI Studio assessment UI (author / take / result).
//
// The UI is a thin client over the deterministic scoring API: it sends
// option picks and displays the server's score — it never computes one, and
// the take view never marks the correct answer.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

const DETAIL = "src/components/university/AssessmentDetail.tsx";
const LIST = "src/components/university/AiAssessments.tsx";

test("the detail UI sends picks and displays the server's score — never computes one", () => {
  const src = q(DETAIL);
  assert.match(src, /setResult\(\{[\s\S]{0,120}score: data\.score/, "the displayed score comes from the API response");
  assert.doesNotMatch(src, /correctCount \/ total|score = .*\/|Math\.round\(.*\) \/ /, "no client-side scoring arithmetic anywhere");
  assert.match(src, /body: JSON\.stringify\(\{ responses \}\)/, "the submit body is option picks only");
});

test("the take view never marks the correct answer", () => {
  const src = q(DETAIL);
  const take = src.slice(src.indexOf("if (taking && items)"), src.indexOf("if (taking && items)") + 3000);
  assert.doesNotMatch(take, /correctOptionId/, "no key is referenced in the take flow");
  assert.match(take, /type="radio"/, "answers are native radios — keyboard accessible");
  assert.match(take, /name=\{item\.id\}/, "one radio group per item");
});

test("the author view marks the key (the learner's own authoring surface)", () => {
  const src = q(DETAIL);
  assert.match(src, /option\.id === item\.correctOptionId \? "text-success"/, "the key is visible only in the author list");
  assert.match(src, /aria-label=\{`Option \$\{index \+ 1\} is correct`\}/, "the correct radio carries an accessible name");
});

test("the authoring form is bounded like the API (2–5 options, blank-safe)", () => {
  const src = q(DETAIL);
  assert.match(src, /options\.length < 5/, "at most five option inputs");
  assert.match(src, /Add at least two options\./, "and at least two");
  assert.match(src, /entry\.index === correctIndex/, "the correct index survives blank-option filtering");
  assert.match(src, /Mark a filled option as correct\./, "a blank marked option is refused");
});

test("the UI meets the a11y floor (labelled controls, 44px targets, visible focus, live result)", () => {
  const src = q(DETAIL);
  assert.match(src, /min-h-\[44px\]/, "interactive targets clear the 44px floor");
  assert.match(src, /focus-visible:ring/, "keyboard focus is always visible");
  assert.match(src, /role="status"/, "the graded result is announced politely");
  assert.match(q(LIST), /aria-expanded=\{open\}/, "the list disclosure exposes its state (proper disclosure semantics)");
});

test("the list wires the detail panel per assessment", () => {
  const list = q(LIST);
  assert.match(list, /<AssessmentDetail assessmentId=\{row\.id\} title=\{row\.title\} \/>/, "each row opens its own detail panel");
});

// ─── Generation UI: the model authors, the key stays server-side ─────────────

test("the generate UI offers only honest sources (own notes or pasted text)", () => {
  const src = q(DETAIL);
  assert.match(src, /fetch\("\/api\/ai\/notes"/, "the note list comes from the learner's own notes");
  assert.match(src, /Pick one of your notes, or paste source text\./, "and never a bodiless request");
  assert.match(src, /api\/ai\/assessments\/\$\{assessmentId\}\/generate/, "generation goes through the server route");
});

test("the generate UI never trusts the model — it reloads the stored items and reports skips", () => {
  const src = q(DETAIL);
  assert.match(src, /await load\(\)/, "the list is re-read from the server after generation");
  assert.match(src, /dropped for failing the invariants/, "dropped items are reported honestly, not hidden");
  assert.match(src, /the answer key is stored server-side/, "the copy states the guarantee");
  assert.doesNotMatch(src, /correctAnswer|correctAnswer:/, "no client-side key handling from generated output");
});

test("the generate UI meets the a11y floor (labelled controls, busy state, live note)", () => {
  const src = q(DETAIL);
  assert.match(src, /Pick a note…/, "the note picker has a labelled default");
  assert.match(src, /disabled=\{generating\}/, "the button disables while generating");
  assert.match(src, /role="status"/, "the added-items note is announced politely");
});