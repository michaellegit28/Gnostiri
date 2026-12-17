// Lesson reversal reuses the shared plan — no second implementation.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");
const ROUTE = "src/app/api/admin/content/lessons/[targetId]/revert/route.ts";

test("lesson reversal is admin-gated and uses the shared plan", () => {
  const src = q(ROUTE);
  assert.match(src, /requireAdmin\(\)/, "only an admin may revert a lesson");
  assert.match(src, /if \(!authorized \|\| !user\)/, "the gate must fail closed");
  assert.match(src, /planContentReversal\(/, "it must not re-implement the reversal rules");
  assert.match(src, /targetType: "lesson"|const TARGET_TYPE = "lesson"/, "the target is a lesson");
});

test("lesson reversal writes a new revision and updates the lesson atomically", () => {
  const src = q(ROUTE);
  assert.match(src, /\$transaction\(/, "apply + record must be atomic");
  assert.match(src, /lesson\.update\(/, "the live lesson content is updated");
  assert.match(src, /content/, "the snapshot applies to the lesson content");
  assert.match(src, /contentRevision\.create\(/, "the reversal is recorded as a new revision");
  assert.doesNotMatch(src, /contentRevision\.delete\(/, "history is never deleted");
  assert.doesNotMatch(src, /contentRevision\.update\(/, "old revisions are immutable");
});