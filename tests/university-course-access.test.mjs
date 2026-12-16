// Phase 1 access resolver — one DB-backed door to the university lane.
//
// The resolver is deliberately separate from the pure enrollment rules so the
// rules stay unit-testable without Prisma. What this pins is the shape of the
// door: it must read the caller's ACTIVE course, from the CourseEnrollment
// table, and it must not fall back to "any published course".

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("the course access resolver reads only the caller's active enrollment", () => {
  const src = q("src/lib/university-course-access.ts");

  assert.match(src, /export async function resolveActiveCourseEnrollment\(/, "resolver must exist");
  assert.match(src, /prisma\.courseEnrollment\.findFirst\(/, "it must read the enrollment table");
  assert.match(src, /status:\s*"active"/, "only an active row may resolve a course");
  assert.match(src, /userId,/, "the caller's id must be part of the where clause");
  assert.match(src, /course:\s*\{[\s\S]*?domain:\s*"university"[\s\S]*?isPublished:\s*true/, "the course must be a published university course");
});

test("the resolver has no fallback to any published course", () => {
  const src = q("src/lib/university-course-access.ts");
  assert.doesNotMatch(
    src,
    /prisma\.course\.findFirst\(\s*\{?\s*where:\s*\{[^}]*isPublished/s,
    "a fallback to any published course would recreate the anonymous/whole-catalogue hole",
  );
});

test("enrollment rows never grant access after they end", async () => {
  const { isEnrolledInCourse, activeEnrollment } = await import("../src/lib/university-enrollment.ts");

  const withdrawn = { id: "old", status: "withdrawn", course: { id: "c1", slug: "anatomy" } };
  const transferred = { id: "new", status: "transferred", course: { id: "c2", slug: "biochem" } };

  assert.equal(isEnrolledInCourse(withdrawn, "anatomy"), false);
  assert.equal(isEnrolledInCourse(transferred, "biochem"), false);
  assert.equal(activeEnrollment([withdrawn, transferred]), null);
});