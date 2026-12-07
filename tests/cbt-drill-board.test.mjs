// Drill board resolution — the drill must drill the board the learner's weak
// topics actually belong to.
//
// The defect: /cbt/drill built its paper from `Profile.preferredExam` (which
// nothing ever wrote before #228, so it was always "jamb") while the weak
// topics themselves carry their board in their topic id ("jamb-english",
// "waec-math"). A learner whose weak spots were WAEC topics got a JAMB paper
// with their topics filtered out — an empty or mismatched drill.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

async function lib() {
  return import("../src/lib/cbt/drill-board.ts");
}

test("the weak topics' own board wins over a stale preference", async () => {
  const { resolveDrillBoard } = await lib();
  assert.equal(resolveDrillBoard(["waec", "waec"], "jamb"), "waec", "the drill follows the weak topics");
});

test("with no weak topics the learner's remembered board is used", async () => {
  const { resolveDrillBoard } = await lib();
  assert.equal(resolveDrillBoard([], "waec"), "waec");
});

test("with neither, the default board stands", async () => {
  const { resolveDrillBoard } = await lib();
  assert.equal(resolveDrillBoard([], null), "jamb");
  assert.equal(resolveDrillBoard([], undefined), "jamb");
});

test("the board is normalised, never mixed-case", async () => {
  const { resolveDrillBoard } = await lib();
  assert.equal(resolveDrillBoard(["WAEC"], "JAMB"), "waec");
  assert.equal(resolveDrillBoard([], " JAMB "), "jamb");
});

test("blank board codes are ignored rather than poisoning the paper", async () => {
  const { resolveDrillBoard } = await lib();
  assert.equal(resolveDrillBoard(["", "  "], "waec"), "waec", "blank codes are skipped");
  assert.equal(resolveDrillBoard(["", "  "], null), "jamb");
});

test("the drill page resolves the board through the shared helper", () => {
  const drill = q("src/app/cbt/drill/page.tsx");
  assert.match(drill, /resolveDrillBoard/, "the page uses the shared resolver");
  assert.match(drill, /review\.map\(\(item\) => item\.examCode\)/, "the review queue's boards are the input");
});
