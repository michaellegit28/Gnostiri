// Behavioral tests for the upload validator — the gate that decides whether a
// contributed question set lands at all. The shipped TypeScript is compiled
// with tsc and the real module exercised.

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = "src/lib/question-set-validator.ts";
const OUT_DIR = mkdtempSync(join(tmpdir(), "gnostiri-qsv-"));

execFileSync(
  process.platform === "win32" ? "npx.cmd" : "npx",
  ["tsc", SOURCE, "--outDir", OUT_DIR, "--module", "esnext", "--target", "es2020", "--moduleResolution", "bundler", "--skipLibCheck"],
  { cwd: ROOT, stdio: "pipe" }
);
const compiled = join(OUT_DIR, "question-set-validator.js");
assert.ok(existsSync(compiled), "the validator compiled");
const { validateQuestionSet } = await import(pathToFileURL(compiled).href);
test.after(() => rmSync(OUT_DIR, { recursive: true, force: true }));

const STEM =
  "A trader in Onitsha market buys a basket of oranges at N2,400 and sells it at N3,000 after three days. Find her percentage profit.";
const row = (over = {}) => ({
  id: "contributed-maths-q1",
  topicSlug: "algebra-foundations",
  questionText: STEM,
  options: ["20%", "25%", "30%", "40%"],
  correctAnswer: "25%",
  explanation: "Profit is N600 on a cost of N2,400, so the percentage is 600/2400 x 100 = 25%.",
  difficulty: "easy",
  ...over,
});
const bank = [
  row(),
  row({ id: "contributed-maths-q2", questionText: STEM + " Variant." }),
];

test("a clean set passes with every row intact", () => {
  const r = validateQuestionSet(bank);
  assert.equal(r.ok, true);
  assert.equal(r.clean.length, 2);
  assert.equal(r.rejected.length, 0);
  assert.equal(r.clean[0].correctAnswer, "25%");
  assert.equal(r.clean[0].reviewStatus, "needs-human-review");
});

test("a key that is not one of the options is rejected", () => {
  const r = validateQuestionSet([row({ correctAnswer: "25 percent" })]);
  assert.equal(r.ok, false);
  assert.match(r.rejected[0].reason, /exact text of one of the options/);
});

test("duplicate options are rejected", () => {
  const r = validateQuestionSet([row({ options: ["25%", "25%", "30%", "40%"] })]);
  assert.match(r.rejected[0].reason, /distinct/);
});

test("a thin stem is rejected — the owner's content bar", () => {
  const r = validateQuestionSet([row({ questionText: "Find x if 2x = 10." })]);
  assert.match(r.rejected[0].reason, /must carry real content/);
});

test("a row claiming to be verified is rejected — an agent never marks verified", () => {
  const r = validateQuestionSet([row({ reviewStatus: "verified" })]);
  assert.match(r.rejected[0].reason, /needs-human-review/);
  const sneaky = validateQuestionSet([row({ markingNote: "verified by staff" })]);
  assert.match(sneaky.rejected[0].reason, /verified/);
});

test("duplicate ids and duplicate stems inside a set are rejected", () => {
  const r = validateQuestionSet(bank.concat([bank[0]]));
  assert.match(r.rejected[0].reason, /duplicate id/);
  const same = validateQuestionSet([bank[0], row({ id: "other", questionText: bank[0].questionText.toUpperCase() })]);
  assert.match(same.rejected[0].reason, /already appears in the set/);
});

test("a stem already in the live bank is rejected — no silent cloning", () => {
  const r = validateQuestionSet([row()], [STEM]);
  assert.match(r.rejected[0].reason, /already exists in the live bank/);
});

test("malformed shapes are rejected, not repaired", () => {
  assert.equal(validateQuestionSet("nope").error, /must be a JSON array/.source ? "the upload must be a JSON array of questions" : null);
  assert.match(validateQuestionSet([]).error ?? "", /no questions/);
  assert.match(validateQuestionSet([{ topicSlug: "x" }]).rejected[0].reason, /id must be a short slug/);
  assert.match(validateQuestionSet([row({ options: ["a", "b"] })]).rejected[0].reason, /expected 4 options/);
});

test("a set where EVERY row fails returns not-ok, not a partial pass", () => {
  const r = validateQuestionSet([row({ correctAnswer: "wrong" }), row({ id: "b", questionText: "short" })]);
  assert.equal(r.ok, false);
  assert.equal(r.clean.length, 0);
  assert.equal(r.rejected.length, 2);
});

test("a partially valid set keeps the good rows and names the bad ones", () => {
  const r = validateQuestionSet([row(), row({ id: "bad", correctAnswer: "nope" })]);
  assert.equal(r.ok, true);
  assert.equal(r.clean.length, 1);
  assert.equal(r.rejected.length, 1);
  assert.equal(r.rejected[0].index, 1);
});