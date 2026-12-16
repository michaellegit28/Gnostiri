// University API access is course-scoped, not merely premium-scoped.
//
// The pages now refuse other courses; the APIs must too. A subscriber enrolled
// in course A cannot read course B's quiz, mark lesson 1 complete, build B's
// exam, or push B's concepts into mastery. These tests pin the decision rules
// and the route wiring before the routes are changed.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("course access is denied when there is no active enrollment", async () => {
  const { evaluateCourseAccess } = await import("../src/lib/university-enrollment.ts");
  const decision = evaluateCourseAccess(null, "course_b");
  assert.equal(decision.allowed, false);
  assert.equal(decision.status, "not-enrolled");
});

test("course access is denied when the active course is another course", async () => {
  const { evaluateCourseAccess } = await import("../src/lib/university-enrollment.ts");
  const decision = evaluateCourseAccess("course_a", "course_b");
  assert.equal(decision.allowed, false);
  assert.equal(decision.status, "wrong-course");
});

test("course access is allowed only for the active course id", async () => {
  const { evaluateCourseAccess } = await import("../src/lib/university-enrollment.ts");
  const decision = evaluateCourseAccess("course_a", "course_a");
  assert.equal(decision.allowed, true);
  assert.equal(decision.status, "allowed");
});

test("the API access helper resolves the caller's active enrollment", () => {
  const src = q("src/lib/university-course-access.ts");
  assert.match(src, /export async function universityCourseAccess\(/, "routes need one reusable access seam");
  assert.match(src, /resolveActiveCourseEnrollment\(/, "it resolves the active enrollment");
  assert.match(src, /evaluateCourseAccess\(/, "it applies the pure course decision");
});

test("course quiz and lesson completion compare the requested course to the active enrollment", () => {
  for (const file of [
    "src/app/api/courses/[courseId]/quiz/route.ts",
    "src/app/api/courses/[courseId]/complete/route.ts",
  ]) {
    const src = q(file);
    assert.match(src, /universityCourseAccess\(/, `${file} must use the shared course access seam`);
    assert.match(
      src,
      /access\(params\.courseId\)/,
      `${file} must gate on the route's requested course id`,
    );
    assert.match(
      src,
      /universityCourseAccess\(\s*user\.id,\s*courseId\s*\)/,
      `${file} must check the requested course id, not only premium`,
    );
  }
});

test("assessment simulation is course-scoped on GET and POST", () => {
  const src = q("src/app/api/assessments/simulate/route.ts");
  assert.match(src, /async function access\(/, "the gate stays a single seam");
  assert.match(src, /access\(\s*String\(body\.courseId\)\s*\)/, "POST checks the body course against the enrollment");
  assert.match(src, /access\(courseId\)/, "GET checks the query course against the enrollment");
});

test("mastery endpoints reject concepts outside the learner's active course", () => {
  for (const file of [
    "src/app/api/mastery/subscribe/route.ts",
    "src/app/api/mastery/review/route.ts",
  ]) {
    const src = q(file);
    assert.match(src, /universityCourseAccess\(/, `${file} must resolve the course before touching mastery`);
    assert.match(src, /courseId: concept\.courseId|course:\s*\{[\s\S]*?id:\s*enrollment\.course\.id/, `${file} must scope the concept by course`);
  }
});