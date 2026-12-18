// Content versioning and reversal.
//
// There is no version history or restore primitive for core content today — an
// edit is unrecoverable. The reversal rule is the important part: a reversal is
// a NEW revision carrying the old snapshot forward, never a destructive UPDATE
// of the live row and never a rewrite of learner attempt history.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("versions advance monotonically for one target", async () => {
  const { nextRevisionVersion } = await import("../src/lib/content-versioning.ts");
  assert.equal(nextRevisionVersion([]), 1, "the first revision is version 1");
  assert.equal(nextRevisionVersion([1]), 2);
  assert.equal(nextRevisionVersion([1, 2, 7]), 8, "the next version follows the highest, not the count");
  assert.equal(nextRevisionVersion([3, 1]), 4, "unordered history still advances correctly");
});

test("a reversal writes a new revision carrying the old snapshot forward", async () => {
  const { buildReversalRevision } = await import("../src/lib/content-versioning.ts");

  const latest = {
    targetType: "question",
    targetId: "q_1",
    version: 4,
    snapshot: { questionText: "wrong text", correctAnswer: "A" },
  };
  const source = {
    targetType: "question",
    targetId: "q_1",
    version: 2,
    snapshot: { questionText: "correct text", correctAnswer: "B" },
  };

  const reversal = buildReversalRevision(latest, source, {
    changedById: "admin_1",
    changedByEmail: "admin@example.test",
    reason: "Reverted to v2 after review",
  });

  assert.equal(reversal.version, 5, "a reversal is a new revision, never an in-place edit");
  assert.deepEqual(reversal.snapshot, source.snapshot, "the old snapshot is carried forward");
  assert.equal(reversal.restoredFromVersion, 2, "the reversal names the version it restored");
  assert.equal(reversal.changedById, "admin_1", "the administrator is recorded");
  assert.doesNotMatch(JSON.stringify(reversal), /"destroy"/, "no destructive marker — it is append-only");
});

test("the schema stores an append-only revision history", () => {
  const schema = q("prisma/schema.prisma");
  const model = schema.match(/model ContentRevision \{[\s\S]*?\n\}/)?.[0] ?? "";
  assert.ok(model.length > 0, "ContentRevision must exist");
  assert.match(model, /snapshot\s+Json/, "the full content snapshot is stored");
  assert.match(model, /version\s+Int/, "each revision is numbered");
  assert.match(model, /@@unique\(\[targetType, targetId, version\]\)/, "one version per target");
  assert.match(model, /restoredFromVersion\s+Int\?/, "a reversal names its source version");
});

test("the versioning migration is additive and never deletes content", () => {
  const migration = q("prisma/migrations/20261217140000_content_versioning/migration.sql");
  assert.match(migration, /CREATE TABLE IF NOT EXISTS "ContentRevision"/, "additive table creation");
  assert.doesNotMatch(migration, /\bDROP\s+TABLE\b/i, "no destructive table drops");
  assert.doesNotMatch(migration, /\bDELETE\s+FROM\b/i, "no content deletion");
  assert.doesNotMatch(migration, /\bUPDATE\s+"Question"/i, "migrations must not rewrite live content");
});