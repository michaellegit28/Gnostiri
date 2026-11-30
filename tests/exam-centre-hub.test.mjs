// Contract tests for the Examination Centre redesign (owner review).
//
// The hub is an action-oriented board picker: no developer documentation,
// no empty format cards, "Continue" at the top, boards that actually have
// content, and quiet banners at the bottom.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

const PAGE = "src/app/highschool/exams/page.tsx";
const BANK = "src/lib/exam-bank.ts";

test("no developer documentation ships on the hub", () => {
  const src = q(PAGE);
  assert.doesNotMatch(src, /How you reach a paper/i, "the route walkthrough is gone");
  assert.doesNotMatch(src, /\/highschool\/exams\/\{/, "no route templates in the UI");
  assert.doesNotMatch(src, /font-mono text-\[11px\] text-cyan-300/, "no printed route strings");
  assert.doesNotMatch(src, /Country/, "the Country step is gone — the country is a one-word label on the card");
});

test("the hero is short and action-oriented", () => {
  const src = q(PAGE);
  assert.match(src, /The examination centre,/, "the title stays");
  assert.match(src, /Select your exam board to start practicing\./, "with one short instruction");
  assert.doesNotMatch(src, /classified by how it actually examines/, "the taxonomy lecture is gone");
});

test("Continue sits at the top, directly under the hero", () => {
  const src = q(PAGE);
  const heroEnd = src.indexOf("Continue — resuming is the likeliest intent");
  const boardsStart = src.indexOf("Only classes with at least one classified board are shown") >= 0
    ? src.indexOf("populatedClasses.map")
    : src.indexOf("// Boards");
  assert.ok(heroEnd > 0, "the continue block exists");
  assert.ok(heroEnd < boardsStart, "and it renders before the board list");
});

test("empty format classes are never shown — only classes with boards", () => {
  const src = q(PAGE);
  assert.match(src, /populatedClasses = EXAM_CLASS_ORDER\.filter\(\(classId\) => EXAM_BANK\.some\(\(b\) => b\.examClass === classId\)\)/, "only populated classes render");
  assert.doesNotMatch(src, /No board is classified under this format yet/, "the empty dashed card is gone");
  assert.doesNotMatch(src, /coming soon/i, "no bare promise line — the classified-yet banner below carries it, with a next step");
});

test("the classified-yet CTA is a quiet banner at the very end", () => {
  const src = q(PAGE);
  assert.match(src, /Your board isn't classified yet\?|Your board isn&apos;t classified yet\?/, "the CTA text stays");
  // the board list is rendered by populatedClasses.map inside the page; BoardCard
  // (same file, below) is not the page, so "Open board" is not the marker.
  const boardsEnd = src.indexOf("populatedClasses.map");
  const banner = src.indexOf("Get notified");
  assert.ok(banner > boardsEnd, "and it sits after the board list");
  assert.doesNotMatch(src, /border-dashed border-line bg-surface\/40 p-8 text-center/, "no massive dashed card");
});

test("the board card is flat: no nested bordered chips, punchy copy", () => {
  const src = q(PAGE);
  assert.doesNotMatch(src, /formats\.map/, "the format tag chips are gone");
  assert.match(src, /practice Qs · /, "counts are inline text, not bordered chips");
  assert.match(src, /Start CBT/, "the primary CTA stays");
  assert.match(src, /Open board/, "and the secondary CTA stays");
  const bank = q(BANK);
  assert.match(bank, /note: "Full CBT simulation\. 100% multiple choice\. 400-mark scoring\."/, "the JAMB copy is punchy");
  assert.doesNotMatch(bank, /gold standard for CBT practice/, "the wordy note is gone");
});

test("board terminology is consistent (board, not exams, in the buttons)", () => {
  const src = q(PAGE);
  assert.doesNotMatch(src, /Open exams|Exams →|Open Exams/, "no 'exams' wording on the board buttons");
  assert.match(src, /Open board/, "it is 'Open board' everywhere");
});