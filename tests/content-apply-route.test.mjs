// The publish route contract — the "Gnostiri delivers" step.
//
// Only an admin reaches it, only an APPROVED correction passes the pure plan,
// the write is atomic (baseline revision + new revision + live-row update +
// publish stamp), and nothing outside the publishable text fields is touched.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const src = readFileSync(join(ROOT, "src/app/api/admin/content/apply-proposal/route.ts"), "utf8");

test("the publish route is admin-gated and fails closed", () => {
  assert.match(src, /requireAdmin\(\)/, "only an admin may publish");
  assert.match(src, /if \(!authorized \|\| !user\)/, "the gate must fail closed");
});

test("the pure plan gates every publish", () => {
  assert.match(src, /planProposalPublication\(/, "the pure rules decide what may be published");
  assert.match(src, /already-published[\s\S]*?409|409[\s\S]*?already-published/, "a second publish is refused");
});

test("the write is atomic and lands in the append-only history", () => {
  assert.match(src, /\$transaction\(/, "baseline + revision + live update + publish stamp are one transaction");
  assert.match(src, /contentRevision\.create\(/, "the change is recorded as a revision");
  assert.match(src, /Baseline recorded before publication/, "a first write still gets a reversible baseline");
  assert.match(src, /nextRevisionVersion\(/, "the version continues the target's history");
  assert.match(src, /question\.update\(/, "the live row is updated");
  assert.match(src, /publishedAt: new Date\(\)/, "the contribution is stamped as published");
  assert.doesNotMatch(src, /contentRevision\.(update|delete)\(/, "history is never edited or deleted");
});

test("the published text is server-owned and answer keys are untouchable", () => {
  assert.doesNotMatch(src, /correctAnswer[\s\S]*?plan\.value|plan\.value[\s\S]*?correctAnswer/, "answer keys are never auto-applied");
  assert.match(src, /proposedCorrection: true/, "the approved text is read from the contribution row, not the request");
  const bodyUsage = src.indexOf("req.json()");
  const planCall = src.indexOf("planProposalPublication(");
  assert.ok(bodyUsage > -1 && planCall > bodyUsage, "the body is parsed before the plan runs");
  assert.doesNotMatch(src, /value:\s*[^,}]*body/, "no request field feeds the published value");
});
