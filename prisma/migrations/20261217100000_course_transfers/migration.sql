-- Controlled course transfers — additive only.
--
-- A transfer is a REQUEST, not a self-service move. An administrator approves
-- or rejects it; the decision (who and when) is stored on the row. Both course
-- ids remain, so the request is auditable after it is decided.

CREATE TABLE IF NOT EXISTS "CourseTransfer" (
  "id"           TEXT PRIMARY KEY,
  "userId"       TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "fromCourseId" TEXT NOT NULL REFERENCES "Course"("id") ON DELETE CASCADE,
  "toCourseId"   TEXT NOT NULL REFERENCES "Course"("id") ON DELETE CASCADE,
  "status"       TEXT NOT NULL DEFAULT 'requested',
  "reason"       TEXT,
  "decisionNote" TEXT,
  "requestedAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "decidedAt"    TIMESTAMP(3),
  "approvedById" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  CONSTRAINT "CourseTransfer_status_check"
    CHECK ("status" IN ('requested', 'approved', 'rejected', 'cancelled'))
);

CREATE INDEX IF NOT EXISTS "CourseTransfer_userId_idx" ON "CourseTransfer"("userId");
CREATE INDEX IF NOT EXISTS "CourseTransfer_status_idx" ON "CourseTransfer"("status");
CREATE INDEX IF NOT EXISTS "CourseTransfer_approvedById_idx" ON "CourseTransfer"("approvedById");