-- Course enrollment foundation (Phase 1).
--
-- The course-specific university environment needs one server-side door:
-- exactly one active CourseEnrollment per user. This migration is additive
-- and non-destructive. It creates a new table and a PARTIAL unique index.
--
-- Why a partial index instead of @@unique([userId]) in the schema:
-- Prisma cannot express "unique only where status = 'active'" declaratively,
-- and a whole-row unique would prevent legitimate enrollment history
-- (withdrawn/transferred rows for the same user), which is exactly the data
-- a controlled transfer and audit trail need.

CREATE TABLE IF NOT EXISTS "CourseEnrollment" (
  "id"        TEXT PRIMARY KEY,
  "userId"    TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "courseId"  TEXT NOT NULL REFERENCES "Course"("id") ON DELETE CASCADE,
  "status"    TEXT NOT NULL DEFAULT 'active',
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "endedAt"   TIMESTAMP(3),
  CONSTRAINT "CourseEnrollment_status_check"
    CHECK ("status" IN ('active', 'transferred', 'withdrawn'))
);

-- One ACTIVE course per user. This is the hard architectural constraint.
CREATE UNIQUE INDEX IF NOT EXISTS "CourseEnrollment_oneActive_userId_key"
  ON "CourseEnrollment"("userId")
  WHERE "status" = 'active';

CREATE INDEX IF NOT EXISTS "CourseEnrollment_userId_idx" ON "CourseEnrollment"("userId");
CREATE INDEX IF NOT EXISTS "CourseEnrollment_courseId_idx" ON "CourseEnrollment"("courseId");