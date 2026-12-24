// Student-facing controlled course transfer request.
//
// The transfer API already refuses to move a learner; this surface is only the
// request door. It must stay server-gated on an active enrollment, render the
// form for other published university courses, and submit to the existing
// admin-review route without writing enrollment rows from the browser.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

const PAGE = "src/app/university/transfer/page.tsx";
const FORM = "src/app/university/transfer/TransferRequestForm.tsx";

test("the transfer request page is server-gated on an active university enrollment", () => {
  const src = q(PAGE);
  assert.doesNotMatch(src, /^["']use client["']/m, "the gate and course read stay server-side");
  assert.match(src, /requireUniversityReader\(/, "a learner without an active course is redirected to choose");
  assert.match(src, /resolveActiveCourseEnrollment\(/, "the active course is resolved server-side");
  assert.match(src, /domain:\s*"university"[\s\S]*?isPublished:\s*true|isPublished:\s*true[\s\S]*?domain:\s*"university"/, "only published university courses are offered");
  assert.match(src, /id:\s*\{\s*not:\s*(?:enrollment\.course|activeCourse)\.id\s*\}/, "the active course is excluded from transfer targets");
});

test("the transfer request page reads pending requests and degrades honestly", () => {
  const src = q(PAGE);
  assert.match(src, /courseTransfer\.findFirst\(\{[\s\S]*?status:\s*"requested"/, "an existing pending request is shown");
  assert.match(src, /catch\s*\{[\s\S]*?not provisioned|catch[\s\S]*?unavailable/i, "a missing transfer table is explained, not crashed");
  assert.match(src, /<TransferRequestForm/, "the page delegates the request to the client form");
});

test("the transfer form posts to the existing request API and never changes enrollment", () => {
  const src = q(FORM);
  assert.match(src, /^["']use client["']/m, "the form is a client control");
  assert.match(src, /\/api\/university\/transfer/, "it submits to the existing transfer request route");
  assert.match(src, /JSON\.stringify\(\{[^}]*toCourseSlug[^}]*\}\)/, "the chosen course slug is sent to the server");
  assert.doesNotMatch(src, /courseEnrollment\.(update|create)\(/, "the browser never writes enrollment rows");
  assert.doesNotMatch(src, /prisma\./, "the browser never talks to the database");
  assert.doesNotMatch(src, /hasPremiumAccess\(/, "the form never re-implements entitlement");
});

test("the transfer form is accessible and keeps 44px controls", () => {
  const src = q(FORM);
  assert.match(src, /<label[\s\S]*?htmlFor=/, "fields have real labels");
  assert.match(src, /<select[\s\S]*?id=/, "the course select is labelled");
  assert.match(src, /role="alert"/, "errors are announced");
  assert.match(src, /min-h-\[44px\]/, "the submit control meets the tap target");
});

test("the course page links learners to the transfer request door", () => {
  const src = q("src/app/university/[course]/page.tsx");
  assert.match(src, /href="\/university\/transfer"/, "an enrolled learner can reach the controlled transfer request");
  assert.match(src, /Request transfer/, "the link names the action honestly");
});
