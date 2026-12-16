// University enrollment request rules.
//
// Enrollment is the door into the course-specific university environment, so
// the write path cannot be "trust the client's course id and insert a row".
// These tests pin the decision BEFORE a row exists, then the route contract
// that the row is only created from a validated published university course.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("requesting the already-active course is idempotent, not a conflict", async () => {
  const { evaluateEnrollmentRequest } = await import("../src/lib/university-enrollment.ts");
  const active = { id: "course_1", slug: "gross-anatomy-i" };

  const decision = evaluateEnrollmentRequest(active, "gross-anatomy-i", true);
  assert.equal(decision.allowed, true);
  assert.equal(decision.status, "already-enrolled");
});

test("a second different course is refused until a controlled transfer exists", async () => {
  const { evaluateEnrollmentRequest } = await import("../src/lib/university-enrollment.ts");
  const active = { id: "course_1", slug: "gross-anatomy-i" };

  const decision = evaluateEnrollmentRequest(active, "biochemistry", true);
  assert.equal(decision.allowed, false);
  assert.equal(decision.status, "conflict");
});

test("university enrollment requires university access", async () => {
  const { evaluateEnrollmentRequest } = await import("../src/lib/university-enrollment.ts");

  const decision = evaluateEnrollmentRequest(null, "gross-anatomy-i", false);
  assert.equal(decision.allowed, false);
  assert.equal(decision.status, "payment-required");
});

test("with no active course and access, the request may enroll", async () => {
  const { evaluateEnrollmentRequest } = await import("../src/lib/university-enrollment.ts");

  const decision = evaluateEnrollmentRequest(null, "gross-anatomy-i", true);
  assert.equal(decision.allowed, true);
  assert.equal(decision.status, "enroll");
});

test("the enrollment route validates the caller, entitlement and active enrollment", () => {
  const src = q("src/app/api/university/enroll/route.ts");

  assert.match(src, /getCurrentUser\(\)/, "the caller must be resolved before any write");
  assert.match(src, /if \(!user\)[\s\S]*?Authentication required/, "an unauthenticated caller is rejected");
  assert.match(src, /hasPremiumAccess\(\{ id: user\.id, email: user\.email \}, "university"\)/, "university access must be checked");
  assert.match(src, /resolveActiveCourseEnrollment\(/, "the active enrollment is resolved before a write");
  assert.match(src, /evaluateEnrollmentRequest\(/, "the pure decision gates the write");
  assert.match(src, /courseEnrollment\.create\(/, "enrollment creates a row");
});

test("the enrollment route never trusts a client-supplied course row or status", () => {
  const src = q("src/app/api/university/enroll/route.ts");

  assert.match(
    src,
    /prisma\.course\.findFirst\(\{[\s\S]*?domain:\s*"university"[\s\S]*?isPublished:\s*true/,
    "the course must be re-resolved as a published university course server-side",
  );
  assert.match(
    src,
    /data: \{[\s\S]*?userId: user\.id[\s\S]*?status: "active"/,
    "the row is written with the caller's id and the active status, not the client's",
  );
});