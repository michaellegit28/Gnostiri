// Course enrollment is the one-course-per-student constraint.
//
// The enrollment model must enforce a SINGLE ACTIVE course server-side, not
// merely "hide other courses in the UI". These tests pin the pure rules and
// the additive migration contract that implements them.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("only an active enrollment grants course access", async () => {
  const { isEnrollmentActive, activeEnrollment } = await import("../src/lib/university-enrollment.ts");

  assert.equal(isEnrollmentActive({ status: "active" }), true);
  assert.equal(isEnrollmentActive({ status: "transferred" }), false);
  assert.equal(isEnrollmentActive({ status: "withdrawn" }), false);
  assert.equal(isEnrollmentActive(null), false);

  const list = [
    { id: "old", status: "withdrawn" },
    { id: "new", status: "active" },
  ];
  assert.equal(activeEnrollment(list)?.id, "new");
  assert.equal(activeEnrollment([]), null);
  assert.equal(activeEnrollment(null), null);
});

test("course scope compares the active enrollment's course, not a waiter/old row", async () => {
  const { isEnrolledInCourse } = await import("../src/lib/university-enrollment.ts");

  const active = { id: "e1", status: "active", course: { slug: "gross-anatomy-i", id: "course_1" } };
  const withdrawn = { id: "e2", status: "withdrawn", course: { slug: "biochemistry", id: "course_2" } };

  assert.equal(isEnrolledInCourse(active, "gross-anatomy-i"), true);
  assert.equal(isEnrolledInCourse(active, "biochemistry"), false);
  assert.equal(isEnrolledInCourse(withdrawn, "biochemistry"), false);
  assert.equal(isEnrolledInCourse(null, "gross-anatomy-i"), false);
});

test("an active enrollment resolves a course slug or id consistently", async () => {
  const { activeCourseKey } = await import("../src/lib/university-enrollment.ts");

  assert.equal(
    activeCourseKey({ id: "e1", status: "active", course: { slug: "gross-anatomy-i", id: "course_1" } }),
    "course_1",
  );
  assert.equal(activeCourseKey({ id: "e2", status: "active", course: { id: "course_2" } }), "course_2");
  assert.equal(activeCourseKey(null), null);
});

test("the schema declares a course enrollment with the required lifecycle", () => {
  const schema = q("prisma/schema.prisma");
  assert.match(schema, /model CourseEnrollment \{/, "CourseEnrollment must exist");
  assert.match(schema, /status\s+String/, "enrollment must carry a mutable status");
  assert.match(schema, /startedAt/, "enrollment must record when it began");
  assert.match(schema, /endedAt/, "enrollment must be closable without deleting history");
});

test("the migration enforces one active enrollment per user without deleting rows", () => {
  const files = [
    "prisma/migrations/20261216120000_course_enrollment/migration.sql",
  ];
  const migration = q(files[0]);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS "CourseEnrollment"/, "migration must create the table additively");
  assert.match(
    migration,
    /CREATE UNIQUE INDEX IF NOT EXISTS "CourseEnrollment_oneActive_userId_key"\s+ON "CourseEnrollment"\("userId"\)\s+WHERE "status" = 'active'/,
    "the database must enforce one ACTIVE course per user",
  );
  assert.doesNotMatch(migration, /\bDROP\s+TABLE\b/i, "no destructive table drops");
  assert.doesNotMatch(migration, /\bTRUNCATE\b/i, "no destructive truncate");
  assert.doesNotMatch(migration, /\bDELETE\s+FROM\b/i, "migration must not delete data");
});