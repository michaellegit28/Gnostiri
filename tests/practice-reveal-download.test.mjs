// Contract tests for the practice reveal discipline + downloadable question sets.
//
// Reveal defaults to AFTER SUBMIT (exam-honest, no peeking) with a study-mode
// escape hatch; downloads print the question set only — a downloadable answer
// key would be spoofable by URL, so answers stay revealed in-app.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

const RUNNER = "src/app/highschool/practice/[exam]/[topic]/PracticeRunner.tsx";
const PRINT_PAGE = "src/app/highschool/practice/[exam]/[topic]/print/page.tsx";
const PRINT_BUTTON = "src/app/highschool/practice/[exam]/[topic]/print/PrintButton.tsx";
const PRACTICE_PAGE = "src/app/highschool/practice/[exam]/[topic]/page.tsx";
const CSS = "src/app/globals.css";

test("reveal defaults to after-submit — exam discipline, no peeking", () => {
  const src = q(RUNNER);
  assert.match(src, /useState<"submit" \| "instant">\("submit"\)/, "after submit is the default mode");
  assert.match(src, /if \(revealMode === "submit"\) return;/, "in submit mode no answer is fetched or revealed per question");
  assert.match(src, /the section submit grades[\s\S]{0,120}results phase shows the answer/, "the submit + results path still reveals");
});

test("study mode is a real, accessible escape hatch (not colour-only)", () => {
  const src = q(RUNNER);
  assert.match(src, /aria-label="When answers are revealed"/, "the switch group is named");
  assert.match(src, /aria-pressed=\{mode === option\.id\}/, "and the selected state is exposed, never colour alone");
  assert.match(src, /min-h-\[44px\]/, "targets clear the 44px floor");
  assert.match(src, /Reveal after submit/, "the honest default is labelled");
  assert.match(src, /Reveal instantly/, "and so is study mode");
});

test("the download prints the question set — never the answer key", () => {
  const src = q(PRINT_PAGE);
  assert.match(src, /buildRenderManifest\(/, "same manifest source as the runner");
  assert.match(src, /answers and marking schemes are revealed in-app/, "the copy states why there is no key");
  assert.doesNotMatch(src, /correctAnswer/, "no answer key ships in the print view");
  const button = q(PRINT_BUTTON);
  assert.match(button, /window\.print\(\)/, "the browser print dialog is the download");
  assert.match(button, /Download questions \(PDF\)/, "labelled as a download");
});

test("the download view is reachable and prints cleanly", () => {
  const page = q(PRACTICE_PAGE);
  assert.match(page, /href=\{\`\/highschool\/practice\/\$\{manifest\.boardId\}\/\$\{manifest\.topicId\}\/print`\}/, "the practice page links the download");
  assert.match(page, /Download questions/, "with a clear label");
  const css = q(CSS);
  assert.match(css, /@media print/, "print styles exist");
  assert.match(css, /\.print\\:hidden \{\s*display: none !important;/, "app chrome hides on paper");
});

test("the print layout carries the exam's own structure (sections, marks, instructions)", () => {
  const src = q(PRINT_PAGE);
  assert.match(src, /section\.questionType\} · \{section\.durationMinutes\} min · \{section\.marks\} marks/, "each section keeps its board format");
  assert.match(src, /break-inside-avoid/, "sections don't split across pages mid-question");
  assert.match(src, /String\.fromCharCode\(65 \+ optionIndex\)/, "options are lettered A/B/C/D on paper");
});