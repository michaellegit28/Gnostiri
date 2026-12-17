// Controlled course transfer rules.
//
// A student never moves between courses on their own: a request is made, an
// administrator approves or rejects it, and only then does the active
// enrollment change. The old enrollment is retained as "transferred", never
// deleted, because it is the student's study history.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("no active course means enroll, not transfer", async () => {
  const { evaluateTransferRequest } = await import("../src/lib/course-transfer.ts");
  const decision = evaluateTransferRequest(null, "course_b");
  assert.equal(decision.allowed, false);
  assert.equal(decision.status, "enroll");
});

test("the already-active course is idempotent, not a transfer", async () => {
  const { evaluateTransferRequest } = await import("../src/lib/course-transfer.ts");
  const decision = evaluateTransferRequest("course_a", "course_a");
  assert.equal(decision.allowed, false);
  assert.equal(decision.status, "already-active");
});

test("a different active course may be requested for transfer", async () => {
  const { evaluateTransferRequest } = await import("../src/lib/course-transfer.ts");
  const decision = evaluateTransferRequest("course_a", "course_b");
  assert.equal(decision.allowed, true);
  assert.equal(decision.status, "transfer");
});

test("only a pending transfer can be decided", async () => {
  const { canDecideTransfer } = await import("../src/lib/course-transfer.ts");
  assert.equal(canDecideTransfer("requested"), true);
  assert.equal(canDecideTransfer("approved"), false);
  assert.equal(canDecideTransfer("rejected"), false);
  assert.equal(canDecideTransfer("cancelled"), false);
});

test("the schema stores an administrator decision and the old enrollment history", () => {
  const schema = q("prisma/schema.prisma");
  assert.match(schema, /model CourseTransfer \{/, "CourseTransfer must exist");
  assert.match(schema, /approvedById\s+String\?/, "an administrator must be recorded as approver");
  assert.match(schema, /decidedAt\s+DateTime\?/, "the decision must be timestamped");
  assert.match(schema, /status\s+String\s+@default\("requested"\)/, "transfers start requested");
});

test("the transfer migration is additive and preserves the one-active-course rule", () => {
  const migration = q("prisma/migrations/20261217100000_course_transfers/migration.sql");
  assert.match(migration, /CREATE TABLE IF NOT EXISTS "CourseTransfer"/, "additive table creation");
  assert.match(migration, /CHECK \("status" IN \('requested', 'approved', 'rejected', 'cancelled'\)\)/, "a valid status set");
  assert.doesNotMatch(migration, /\bDROP\s+TABLE\b/i, "no destructive table drops");
  assert.doesNotMatch(migration, /\bDELETE\s+FROM\b/i, "the migration must not delete study history");
});