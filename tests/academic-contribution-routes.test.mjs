// Academic Contributions — route contracts.
//
// The student door only ever CREATES a private submission. The admin door
// decides. Nobody publishes from these routes, and the browser never writes
// identity, status or decision fields.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

const SUBMIT_ROUTE = "src/app/api/university/contributions/route.ts";
const DECISION_ROUTE = "src/app/api/admin/academic-contributions/[id]/decision/route.ts";
const STUDENT_PAGE = "src/app/university/contributions/page.tsx";
const STUDENT_FORM = "src/app/university/contributions/ContributionForm.tsx";

test("the submit route resolves the caller and stores a private submission", () => {
  const src = q(SUBMIT_ROUTE);
  assert.match(src, /getCurrentUser\(\)/, "the caller must be resolved");
  assert.match(src, /if \(!user\)[\s\S]*?Authentication required/, "an anonymous caller is rejected");
  assert.match(src, /isContributionKind\(/, "the kind is validated against the fixed list");
  assert.match(src, /evaluateContributionSubmission\(/, "the pure rules decide what is stored");
  assert.match(src, /academicContribution\.create\(/, "a submission is created");
  assert.match(src, /status:\s*"submitted"/, "the row starts private, waiting for a human");
  assert.match(src, /proposedById:\s*user\.id/, "identity comes from the session");
  assert.doesNotMatch(src, /academicContribution\.(update|delete)\(/, "the student door never edits or deletes");
});

test("the submit route notifies administrators, best-effort", () => {
  const src = q(SUBMIT_ROUTE);
  assert.match(src, /notifyAdmins\(/, "a queued submission must not wait silently");
  const start = src.indexOf("try {", src.indexOf("notifyAdmins"));
  const catchIndex = src.indexOf("catch", start);
  assert.ok(start > -1 && catchIndex > start, "the notification is best-effort (wrapped in try/catch)");
});

test("the decision route is admin-gated and only decides waiting work", () => {
  const src = q(DECISION_ROUTE);
  assert.match(src, /requireAdmin\(\)/, "only an admin may decide");
  assert.match(src, /if \(!authorized \|\| !user\)/, "the gate must fail closed");
  assert.match(src, /canDecideContribution\(/, "a decided contribution cannot be decided again");
  assert.match(src, /canTransitionContribution\(/, "the state machine gates every transition");
  assert.match(src, /reviewedById:\s*user\.id/, "the deciding administrator is recorded");
  assert.match(src, /decidedAt/, "the decision is timestamped");
});

test("no route publishes official content — approval is not publication", () => {
  for (const path of [SUBMIT_ROUTE, DECISION_ROUTE]) {
    const src = q(path);
    assert.doesNotMatch(src, /question\.(update|create|upsert)/, `${path} must not write questions`);
    assert.doesNotMatch(src, /lesson\.(update|create|upsert)/, `${path} must not write lessons`);
    assert.doesNotMatch(src, /course\.(update|create|upsert)/, `${path} must not write courses`);
    assert.doesNotMatch(src, /courseModule\.(update|create|upsert)/, `${path} must not write modules`);
    assert.doesNotMatch(src, /assessmentItem\.(update|create|upsert)/, `${path} must not write assessment items`);
  }
});

test("the student surface shows only the caller's own submissions", () => {
  const src = q(STUDENT_PAGE);
  assert.doesNotMatch(src, /^["']use client["']/m, "the gate and reads stay server-side");
  assert.match(src, /getCurrentUser\(\)/, "the caller must be resolved");
  assert.match(src, /proposedById:\s*user\.id/, "a student reads only their own proposals");
  assert.match(src, /catch/, "a missing table degrades honestly instead of 500ing");
  assert.doesNotMatch(src, /requireAdmin\(\)/, "the student surface does not impersonate the admin gate");
});

test("the contribution form posts to the student API and reports server decisions", () => {
  const src = q(STUDENT_FORM);
  assert.match(src, /^["']use client["']/m, "the form is a client control");
  assert.match(src, /\/api\/university\/contributions/, "it submits to the student route");
  assert.match(src, /role="alert"/, "errors are announced");
  assert.match(src, /min-h-\[44px\]/, "controls keep the 44px floor");
  assert.doesNotMatch(src, /status:\s*["']approved["']/, "the browser never decides");
  assert.doesNotMatch(src, /prisma\./, "the browser never talks to the database");
});

test("the review centre counts waiting contributions and links to the decision surface", () => {
  const src = q("src/app/admin/review/page.tsx");
  assert.match(src, /academicContribution\.count\(\{[\s\S]*?status:\s*"submitted"/, "waiting contributions are a queue");
});

test("a decision notifies the contributor through the shared writer", () => {
  const src = q(DECISION_ROUTE);
  assert.match(src, /createNotification\(/, "the shared single writer is used");
  assert.match(src, /contribution_decision/, "the new typed notification is used");
});
