// One review centre for admin governance.
//
// The queues already exist — reports, contributed question sets, course
// transfers — but they are separate silos. This foundation is ONE landing page
// that shows what is waiting in each, links to the surface that can act, and
// never trusts a client for the admin gate.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("the review centre is a server-side admin surface", () => {
  const src = q("src/app/admin/review/page.tsx");
  assert.doesNotMatch(src, /^["']use client["']/m, "the gate and counts must be server-side");
  assert.match(src, /requireAdmin\(\)/, "it must consult the admin allowlist");
  assert.match(
    src,
    /if \(!authorized\)[\s\S]*?(return|notFound\(\))/,
    "an unauthorized caller gets no queue data",
  );
});

test("the review centre surfaces every governance queue in one place", () => {
  const src = q("src/app/admin/review/page.tsx");

  assert.match(src, /contentReport\.count\(\{[\s\S]*?status:\s*"open"[\s\S]*?\}/, "learner reports waiting");
  assert.match(src, /questionSetDraft\.count\(\{[\s\S]*?status:\s*"submitted"[\s\S]*?\}/, "contributed question sets waiting");
  assert.match(src, /courseTransfer\.count\(\{[\s\S]*?status:\s*"requested"[\s\S]*?\}/, "course transfers waiting");
});

test("the review centre acts through the existing decision surfaces", () => {
  const page = q("src/app/admin/review/page.tsx");
  assert.match(page, /href="\/admin\/content-reports"/, "reports keep their own triage surface");
  assert.match(page, /href="\/admin\/question-sets"/, "question sets keep their promotion surface");
  assert.match(page, /<TransferDecisionForm[\s\S]*?transferId=\{transfer\.id\}/, "transfers use the decision form");

  const form = q("src/app/admin/review/TransferDecisionForm.tsx").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.match(form, /\/api\/admin\/course-transfers\//, "the decision form posts to the admin decision route");
  assert.match(form, /decision: "approve"|decision: "reject"/, "the form may approve or reject");
  assert.doesNotMatch(form, /hasPremiumAccess\(/, "the browser form never re-implements entitlement");
  assert.doesNotMatch(form, /process\.env\.ADMIN_EMAILS/, "the browser form never re-implements the admin gate");
});