// Content review needs a suspected/verified distinction and a severity.
//
// A learner report is currently a flat "open/triaged/fixed/rejected" row with
// no severity and no source. That cannot distinguish an AI-suspected issue from
// a verified one, cannot prioritise blockers, and cannot audit where a finding
// came from. This pins the domain rules before the columns are wired through.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("severity and source are first-class report metadata", async () => {
  const {
    isReportSeverity,
    isReportSource,
    REPORT_SEVERITIES,
    REPORT_SOURCES,
  } = await import("../src/lib/content-reports.ts");

  assert.ok(REPORT_SEVERITIES.includes("blocker"), "a blocker can outrank a typo");
  assert.ok(REPORT_SEVERITIES.includes("info"), "not every finding is actionable");
  assert.equal(isReportSeverity("blocker"), true);
  assert.equal(isReportSeverity("nonsense"), false);

  assert.equal(isReportSource("learner-report"), true);
  assert.equal(isReportSource("ai-review"), true);
  assert.equal(isReportSource("validator"), true);
  assert.equal(isReportSource("someone-else"), false);
});

test("suspected is a real status and is not verified", async () => {
  const { REPORT_STATUSES, isReportStatus, isSuspectedReport } = await import("../src/lib/content-reports.ts");
  assert.ok(REPORT_STATUSES.includes("suspected"), "an AI or reviewer suspicion needs a state");
  assert.equal(isReportStatus("suspected"), true);
  assert.equal(isSuspectedReport("suspected"), true);
  assert.equal(isSuspectedReport("fixed"), false, "fixed is the verified outcome, not the suspicion");
});

test("a suspected report can be escalated to a verified outcome or rejected", async () => {
  const { REPORT_STATUS_TRANSITIONS } = await import("../src/lib/content-reports.ts");
  const fromSuspected = REPORT_STATUS_TRANSITIONS.suspected;
  assert.ok(fromSuspected.includes("fixed"), "a confirmed issue can be marked fixed");
  assert.ok(fromSuspected.includes("rejected"), "a false alarm can be rejected");
  assert.ok(fromSuspected.includes("triaged"), "it can still go back for review");
  assert.ok(REPORT_STATUS_TRANSITIONS.open.includes("suspected"), "a report can be suspected before it is triaged");
});

test("the schema stores severity, source, suggestion and evidence", () => {
  const schema = q("prisma/schema.prisma");
  const model = schema.match(/model ContentReport \{[\s\S]*?\n\}/)?.[0] ?? "";
  assert.ok(model.length > 0, "the ContentReport model must be readable");
  assert.match(model, /severity\s+String\?/, "severity is nullable: learner reports do not assign one");
  assert.match(model, /source\s+String\s+@default\("learner-report"\)/, "the finding's origin is stored");
  assert.match(model, /suggestedFix\s+String\?/, "a correction suggestion is stored");
  assert.match(model, /evidence\s+Json\?/, "structured evidence is stored, not smeared into prose");
});

test("the governance migration is additive and does not rewrite reports", () => {
  const migration = q("prisma/migrations/20261217130000_content_review_governance/migration.sql");
  assert.match(
    migration,
    /ALTER TABLE "ContentReport" ADD COLUMN IF NOT EXISTS "severity" TEXT/,
    "severity is added, not assumed",
  );
  assert.match(
    migration,
    /ALTER TABLE "ContentReport" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'learner-report'/,
    "source defaults honestly for existing learner reports",
  );
  assert.doesNotMatch(migration, /\bDROP\s+COLUMN\b/i, "no destructive column drops");
  assert.doesNotMatch(migration, /\bDELETE\s+FROM\b/i, "no report data deletion");
});