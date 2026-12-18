// Admin reversal apply path — one content type, safe and auditable.
//
// A reversal must never be an in-place “set the row back”. It writes a NEW
// ContentRevision carrying an earlier snapshot forward, then applies that
// snapshot inside the same transaction. If the apply fails, no revision is
// written and the live row is unchanged.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

const ROUTE = "src/app/api/admin/content/questions/[targetId]/revert/route.ts";

test("the reversal route is admin-gated and fails closed", () => {
  const src = q(ROUTE);
  assert.match(src, /requireAdmin\(\)/, "only an admin may revert content");
  assert.match(src, /if \(!authorized \|\| !user\)/, "the gate must check authority, not just a session");
});

test("the reversal route builds a new revision rather than editing history", () => {
  const src = q(ROUTE);
  assert.match(src, /contentRevision\.findMany\(/, "the existing history is read");
  assert.match(src, /buildReversalRevision\(/, "the pure reversal rule builds the next revision");
  assert.match(src, /contentRevision\.create\(/, "the reversal is recorded as a new revision");
  assert.doesNotMatch(src, /contentRevision\.delete\(/, "history is never deleted by a reversal");
  assert.doesNotMatch(src, /contentRevision\.update\(/, "old revisions are immutable");
});

test("the apply path updates the live question and writes the revision together", () => {
  const src = q(ROUTE);
  assert.match(src, /\$transaction\(/, "apply + record must be atomic");
  assert.match(src, /question\.update\(/, "the live row is updated");
  assert.match(src, /restoredFromVersion/, "the new revision names what it restored");
  assert.match(src, /changedById: user\.id/, "the administrator is recorded");
});

test("an unknown requested version is refused", () => {
  const src = q(ROUTE);
  assert.match(
    src,
    /if \(!source\)[\s\S]*?404/,
    "a version that does not exist cannot be restored",
  );
  assert.match(
    src,
    /if \(source\.version >= latest\.version\)[\s\S]*?400|buildReversalRevision\(/,
    "the latest version is not a reversal target",
  );
});