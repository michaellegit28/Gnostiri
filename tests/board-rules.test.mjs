// Contract tests for board-true counts, marking, timing and difficulty
// (owner directive: follow every board's way of examining).
//
// Nothing is invented: the difficulty mix is MEASURED from the board's own
// bank, timing comes from the board's papers, and marking comes from the
// board's scoring preset.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

const BANK = "src/lib/board-bank.ts";
const PAGE = "src/app/highschool/exams/[exam]/page.tsx";

test("the difficulty mix is measured from the bank, never an invented target", () => {
  const src = q(BANK);
  assert.match(src, /export const boardDifficultyMix = unstable_cache\(/, "one shared measurement");
  assert.match(src, /prisma\.question\.groupBy\(\{[\s\S]{0,200}by: \["difficulty"\]/, "grouped by the questions' own difficulty");
  assert.match(src, /NOT: \{ boardTags: \{ some: \{ examinationId, tier: "NOT_EXAMINED" \} \} \}/, "RULE 4 — excluded questions never count");
  // No hardcoded target distribution anywhere (comments may discuss the rule).
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(code, /easy:\s*\d{2}|hard:\s*\d{2}|MIX\s*=/, "no invented distribution");
});

test("the board page shows the board's marking, timing and difficulty", () => {
  const page = q(PAGE);
  assert.match(page, /boardDifficultyMix(?:Direct)?\(boardCode, examination\.id\)/, "the page measures the board's own bank (direct or cached read)");
  assert.match(page, /scoringExplainer\(cbtPreset\.scoring\)/, "marking comes from the board's scoring preset");
  assert.match(page, /paper\.durationMinutes/, "timing comes from the board's papers");
  assert.match(page, /How this board examines/, "and it is labelled as the board's rules, not ours");
  assert.match(page, /<h2[^>]*>\s*How this board examines/, "the label is a visible heading, not a comment");
  assert.match(page, /measured across \{difficultyMix\.total\.toLocaleString\(\)\} questions/, "the mix shows its sample size");
});

test("question counts follow the bank with no platform cap", () => {
  // Session sizing is the bank's own size; nothing slices a fixed number.
  const manifest = q("src/lib/exam-manifest.ts");
  assert.doesNotMatch(manifest, /take: \d+|slice\(0, \d+\)/, "no artificial session cap in the manifest");
  const page = q(PAGE);
  assert.match(page, /treeQuestionCount\.toLocaleString\(\)/, "the hero prints the bank's real count");
});