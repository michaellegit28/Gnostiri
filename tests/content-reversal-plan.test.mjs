// Shared reversal planning.
//
// Question reversal and lesson reversal must not each re-implement the rules.
// The plan is pure: it decides baseline-first-recording, missing version,
// invalid snapshot, latest-version refusal, and the exact new revision fields.

import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");

test("first reversal records a baseline instead of guessing", async () => {
  const { planContentReversal } = await import(join(ROOT, "src/lib/content-reversal.ts"));

  const plan = planContentReversal({
    currentSnapshot: { id: "x", title: "current" },
    revisions: [],
    requestedVersion: 1,
    reason: null,
  });

  assert.equal(plan.status, "baseline");
  if (plan.status === "baseline") {
    assert.equal(plan.baseline.version, 1);
    assert.deepEqual(plan.baseline.snapshot, { id: "x", title: "current" });
  }
});

test("no current row means nothing to reverse", async () => {
  const { planContentReversal } = await import(join(ROOT, "src/lib/content-reversal.ts"));

  const plan = planContentReversal({
    currentSnapshot: null,
    revisions: [],
    requestedVersion: 1,
    reason: null,
  });
  assert.equal(plan.status, "not-found");
});

test("an unknown requested version is refused", async () => {
  const { planContentReversal } = await import(join(ROOT, "src/lib/content-reversal.ts"));

  const plan = planContentReversal({
    currentSnapshot: { id: "q" },
    revisions: [
      { targetType: "question", targetId: "q", version: 1, snapshot: { ok: true } },
      { targetType: "question", targetId: "q", version: 2, snapshot: { ok: false } },
    ],
    requestedVersion: 9,
    reason: null,
  });
  assert.equal(plan.status, "missing-source");
});

test("the latest version cannot be reversed to itself", async () => {
  const { planContentReversal } = await import(join(ROOT, "src/lib/content-reversal.ts"));

  const plan = planContentReversal({
    currentSnapshot: { id: "q" },
    revisions: [
      { targetType: "question", targetId: "q", version: 1, snapshot: { ok: true } },
      { targetType: "question", targetId: "q", version: 2, snapshot: { ok: false } },
    ],
    requestedVersion: 2,
    reason: null,
  });
  assert.equal(plan.status, "latest-requested");
});

test("an invalid snapshot is refused before any write", async () => {
  const { planContentReversal } = await import(join(ROOT, "src/lib/content-reversal.ts"));

  const plan = planContentReversal({
    currentSnapshot: { id: "q" },
    revisions: [
      { targetType: "question", targetId: "q", version: 1, snapshot: { broken: true } },
      { targetType: "question", targetId: "q", version: 2, snapshot: { ok: true } },
    ],
    requestedVersion: 1,
    reason: "restore",
    validate: (snapshot) => typeof snapshot === "object" && snapshot !== null && "ok" in snapshot,
  });
  assert.equal(plan.status, "invalid-source");
});

test("a valid reversal plan carries the old snapshot forward", async () => {
  const { planContentReversal } = await import(join(ROOT, "src/lib/content-reversal.ts"));

  const plan = planContentReversal({
    currentSnapshot: { id: "q" },
    revisions: [
      { targetType: "question", targetId: "q", version: 1, snapshot: { ok: true } },
      { targetType: "question", targetId: "q", version: 3, snapshot: { ok: false } },
    ],
    requestedVersion: 1,
    reason: "review revert",
  });

  assert.equal(plan.status, "ok");
  if (plan.status === "ok") {
    assert.equal(plan.reversal.version, 4, "a reversal is the next version, not an edit");
    assert.equal(plan.reversal.restoredFromVersion, 1);
    assert.deepEqual(plan.reversal.snapshot, { ok: true });
    assert.equal(plan.reversal.reason, "review revert");
  }
});