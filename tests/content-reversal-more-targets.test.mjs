// Course, module and assessment-item reversal reuse the shared plan.
//
// Each route is admin-gated, plans through `planContentReversal`, applies the
// snapshot and writes the revision in one transaction, and never edits or
// deletes revision history.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

const ROUTES = [
  {
    path: "src/app/api/admin/content/courses/[targetId]/revert/route.ts",
    targetType: "course",
    liveUpdate: /course\.update\(/,
  },
  {
    path: "src/app/api/admin/content/course-modules/[targetId]/revert/route.ts",
    targetType: "courseModule",
    liveUpdate: /courseModule\.update\(/,
  },
  {
    path: "src/app/api/admin/content/assessment-items/[targetId]/revert/route.ts",
    targetType: "assessmentItem",
    liveUpdate: /assessmentItem\.update\(/,
  },
];

test("every additional reversal route is admin-gated and uses the shared plan", () => {
  for (const route of ROUTES) {
    const src = q(route.path);
    assert.match(src, /requireAdmin\(\)/, `${route.path} must gate on ADMIN_EMAILS`);
    assert.match(src, /if \(!authorized \|\| !user\)/, `${route.path} must fail closed`);
    assert.match(src, /planContentReversal\(/, `${route.path} must reuse the shared plan`);
    assert.match(src, new RegExp(`TARGET_TYPE = "${route.targetType}"`), `${route.path} targets ${route.targetType}`);
  }
});

test("every additional reversal route applies atomically and preserves history", () => {
  for (const route of ROUTES) {
    const src = q(route.path);
    assert.match(src, /\$transaction\(/, `${route.path} must apply + record atomically`);
    assert.match(src, route.liveUpdate, `${route.path} updates the live row`);
    assert.match(src, /contentRevision\.create\(/, `${route.path} records the reversal`);
    assert.doesNotMatch(src, /contentRevision\.update\(/, `${route.path} never edits history`);
    assert.doesNotMatch(src, /contentRevision\.delete\(/, `${route.path} never deletes history`);
  }
});

test("assessment-item reversal never silently changes human review status", () => {
  const src = q("src/app/api/admin/content/assessment-items/[targetId]/revert/route.ts");
  assert.doesNotMatch(
    src,
    /reviewStatus:\s*["']verified["']/,
    "a content reversal must not write verified review status",
  );
});