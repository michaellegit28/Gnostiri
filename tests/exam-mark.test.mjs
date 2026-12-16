// Mark-for-review lives alongside the answer in the attempt's `answers` JSON.
// The rules are easy to get subtly wrong — a merge that drops the answer, or
// a count that counts a flag twice — so they are pinned here as pure
// functions rather than left to the UI.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isMarked,
  markedIds,
  markedCount,
  setMarked,
  mergeMarks,
  carryMarks,
} from "../src/lib/exam/mark.ts";

test("a mark can be read back", () => {
  const entries = [
    { questionId: "q1", marked: true },
    { questionId: "q2", marked: false },
  ];
  assert.equal(isMarked(entries, "q1"), true);
  assert.equal(isMarked(entries, "q2"), false);
  assert.equal(isMarked(entries, "q3"), false, "an unknown question is not marked");
  assert.equal(isMarked(null, "q1"), false);
  assert.equal(isMarked(undefined, "q1"), false);
});

test("the marked ids and the count agree with each other", () => {
  const entries = [
    { questionId: "q1", marked: true },
    { questionId: "q2" },
    { questionId: "q3", marked: true },
  ];
  assert.deepEqual(markedIds(entries), ["q1", "q3"]);
  assert.equal(markedCount(entries), 2);
  assert.equal(markedCount([]), 0);
  assert.equal(markedCount(null), 0);
});

test("setting a mark PRESERVES the answer on the same entry", () => {
  // This is the one that matters: on a practice session the entry carries the
  // learner's answer and its source. A merge that replaced the entry would
  // silently wipe their work.
  const stored = [{ questionId: "q1", selectedAnswer: "B", source: "reveal" }];
  const next = setMarked(stored, "q1", true);

  assert.equal(next.length, 1);
  assert.equal(next[0].marked, true);
  assert.equal(next[0].selectedAnswer, "B", "the answer survives");
  assert.equal(next[0].source, "reveal", "and so does its source");
  assert.equal(stored[0].marked, undefined, "the input is not mutated");
});

test("a question can be marked before it is answered", () => {
  const next = setMarked([], "q9", true);
  assert.equal(next.length, 1);
  assert.equal(next[0].questionId, "q9");
  assert.equal(next[0].marked, true);
  assert.equal(isMarked(next, "q9"), true);
});

test("a mark can be taken off again", () => {
  const next = setMarked([{ questionId: "q1", marked: true }], "q1", false);
  assert.equal(next[0].marked, false);
  assert.equal(isMarked(next, "q1"), false);
});

test("merging client marks never touches the stored answer", () => {
  const stored = [
    { questionId: "q1", selectedAnswer: "C", source: "draft" },
    { questionId: "q2", selectedAnswer: "A", source: "reveal" },
  ];
  const next = mergeMarks(stored, [{ questionId: "q2", marked: true }]);

  assert.equal(next[0].selectedAnswer, "C");
  assert.equal(next[0].marked, undefined, "an unmarked question stays unmarked");
  assert.equal(next[1].selectedAnswer, "A");
  assert.equal(next[1].marked, true);
  assert.equal(next.length, 2, "no entry is duplicated");
});

test("an answer save CARRIES the review mark across", () => {
  // Real bug found while wiring this: /api/practice/draft rebuilds a section's
  // answers from the client's answer list, and the client's list carries the
  // ANSWER, not the flag. A plain overwrite therefore silently drops every
  // mark the learner set.
  const stored = [
    { questionId: "q1", selectedAnswer: "C", source: "draft", marked: true },
    { questionId: "q2", selectedAnswer: null, marked: true },
  ];
  const fromClient = [
    { questionId: "q1", selectedAnswer: "D", source: "draft" },
    { questionId: "q2", selectedAnswer: "A", source: "draft" },
  ];

  const merged = carryMarks(stored, fromClient);

  assert.equal(merged[0].selectedAnswer, "D", "the client's new answer wins");
  assert.equal(merged[0].marked, true, "but the stored mark is not lost");
  assert.equal(merged[1].marked, true);
  assert.equal(merged.length, 2);
});

test("carrying marks never invents a mark that was not set", () => {
  const stored = [{ questionId: "q1", selectedAnswer: "C" }];
  const merged = carryMarks(stored, [{ questionId: "q1", selectedAnswer: "D", marked: false }]);
  assert.equal(merged[0].marked, false, "an explicit clear stays clear");
  assert.equal(isMarked(merged, "q1"), false);
  const untouched = carryMarks(stored, [{ questionId: "q1", selectedAnswer: "D" }]);
  assert.equal(untouched[0].marked, undefined, "no mark, no mark key");
});

test("merging ignores rubbish without throwing", () => {
  const next = mergeMarks(null, [{ questionId: "", marked: true }]);
  assert.deepEqual(next, []);
  assert.equal(markedCount(mergeMarks(undefined, [])), 0);
});
