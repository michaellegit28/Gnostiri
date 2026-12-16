// Course-specific enforcement: an active enrollment is not enough.
//
// The enrollment must match the course the route was asked for. Without this
// check, a subscriber enrolled in course A can still read course B by URL —
// the exact hole the Phase 1 model exists to close. These are source-order
// contracts because the ordering IS the security boundary.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

const COURSE_PAGES = [
  "src/app/university/[course]/page.tsx",
  "src/app/university/[course]/lessons/[lesson]/page.tsx",
  "src/app/university/[course]/concepts/page.tsx",
  "src/app/university/[course]/exams/page.tsx",
];

function firstIndex(source, patterns) {
  const list = Array.isArray(patterns) ? patterns : [patterns];
  const matches = list.map((pattern) => {
    const found = pattern.exec(source);
    return found ? found.index : Number.POSITIVE_INFINITY;
  });
  return Math.min(...matches);
}

test("course access is an enrollment comparison, not just any active enrollment", () => {
  const src = q("src/lib/university-access.ts");
  assert.match(src, /export async function requireUniversityCourse\(/, "a course-specific gate must exist");
  assert.match(src, /requireUniversityCourse\(\s*requestedCourseSlug/, "it must take the requested course");
  assert.match(
    src,
    /enrollment\.course\.slug !== requestedCourseSlug/,
    "a mismatched active course must not be treated as permission",
  );
});

test("every course-specific page resolves the matching course before reading it", () => {
  for (const file of COURSE_PAGES) {
    const src = q(file);
    const gateIndex = firstIndex(src, /await\s+requireUniversityCourse\(/);
    const dataIndex = firstIndex(src, [/await\s+prisma\.course\b/, /await\s+prisma\.courseLesson\b/]);

    assert.ok(Number.isFinite(gateIndex), `${file} never gates on the requested course`);
    assert.ok(
      gateIndex < dataIndex,
      `${file} reads course data at byte ${dataIndex} before gating on it at byte ${gateIndex}`,
    );
  }
});

test("the university index stops being a public catalogue once enrollment exists", () => {
  const src = q("src/app/university/page.tsx");
  const gateIndex = firstIndex(src, [/await\s+requireUniversityReader\(/, /await\s+resolveActiveCourseEnrollment\(/]);
  const dataIndex = firstIndex(src, /await\s+prisma\.course\.findMany\(/);

  assert.ok(Number.isFinite(gateIndex), "the index must resolve enrollment first");
  assert.ok(gateIndex < dataIndex, "the index must not query courses before it knows the learner's course");
  assert.match(
    src,
    /redirect\(`\/university\/\$\{enrollment\.course\.slug\}`\)|redirect\(\/university\/\$\{enrollment\.course\.slug\}/,
    "an enrolled learner is sent to their own course, not the whole catalogue",
  );
});

test("the enrollment-choice door exists and does not loop through the course gate", () => {
  assert.ok(
    ["src/app/university/choose/page.tsx"].every((file) => q(file).length > 0),
    "the enrollment-choice page must exist",
  );
  const choose = q("src/app/university/choose/page.tsx");
  assert.doesNotMatch(choose, /requireUniversityReader\(/, "the choice page cannot demand an active enrollment");
  assert.match(choose, /resolveActiveCourseEnrollment\(/, "it must detect an already-active course and redirect away");
  assert.match(choose, /EnrollCourseButton/, "it must render the enrollment control");
  assert.match(choose, /hasPremiumAccess\(/, "course access is still required to enroll");

  const control = q("src/app/university/choose/EnrollCourseButton.tsx");
  assert.match(control, /\/api\/university\/enroll/, "the control submits to the enrollment endpoint");
  assert.doesNotMatch(control, /hasPremiumAccess\(/, "the browser button must not decide access");
});