// Controlled transfer routes.
//
// Students request; administrators decide. The request route must never change
// the active enrollment, and the decision route must never approve anything
// but a `requested` transfer. Approval moves the active course exactly once
// and leaves the old enrollment as `transferred` history.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

const REQUEST_ROUTE = "src/app/api/university/transfer/route.ts";
const DECISION_ROUTE = "src/app/api/admin/course-transfers/[id]/decision/route.ts";

test("a transfer request never changes the active enrollment", () => {
  const src = q(REQUEST_ROUTE);
  assert.match(src, /getCurrentUser\(\)/, "the caller must be resolved");
  assert.match(src, /resolveActiveCourseEnrollment\(/, "the active course must be read");
  assert.match(src, /evaluateTransferRequest\(/, "the pure rules decide the door");
  assert.match(src, /courseTransfer\.create\(/, "a request is stored");
  assert.doesNotMatch(
    src,
    /courseEnrollment\.(update|create)\(/,
    "a student request must not start, end or move an enrollment",
  );
});

test("the target course is re-resolved as a published university course", () => {
  const src = q(REQUEST_ROUTE);
  assert.match(
    src,
    /prisma\.course\.findFirst\(\{[\s\S]*?domain:\s*"university"[\s\S]*?isPublished:\s*true/,
    "the route may not trust the requested slug",
  );
});

test("the decision route is admin-gated and only decides requested transfers", () => {
  const src = q(DECISION_ROUTE);
  assert.match(src, /requireAdmin\(\)/, "only an admin may decide");
  assert.match(src, /if \(!authorized \|\| !user\)/, "the gate must fail closed");
  assert.match(src, /canDecideTransfer\(/, "the decision must check the transfer state");
  assert.match(
    src,
    /if \(!canDecideTransfer\(transfer\.status\)\)[\s\S]*?409/,
    "an already-decided transfer cannot be decided again",
  );
});

test("approval moves the active enrollment and records the administrator", () => {
  const src = q(DECISION_ROUTE);
  assert.match(src, /courseEnrollment\.update\(/, "the old active enrollment is ended");
  assert.match(src, /status:\s*ENDED_ENROLLMENT_STATUS|status:\s*"transferred"/, "the old row stays as history, not deleted");
  assert.match(src, /endedAt:/, "the ended row is timestamped");
  assert.match(src, /status:\s*"approved"/, "the transfer is marked approved");
  assert.match(src, /approvedById:\s*user\.id/, "the approving administrator is recorded");
  assert.match(src, /decidedAt,/, "the decision is timestamped");
});

test("rejection leaves the enrollment unchanged", () => {
  const src = q(DECISION_ROUTE);
  const marker = 'if (decision === "reject")';
  const rejectIndex = src.indexOf(marker);
  assert.ok(rejectIndex >= 0, "the rejection branch must be explicit");
  const tryIndex = src.indexOf("\n  try {", rejectIndex);
  const rejectBranch = src.slice(rejectIndex, tryIndex === -1 ? undefined : tryIndex);
  assert.match(rejectBranch, /status:\s*"rejected"/, "a rejection is stored");
  assert.doesNotMatch(rejectBranch, /courseEnrollment\.update\(/, "a rejection must not touch enrollment");
});