-- Academic Contributions — additive only (directive §5).
--
-- A student PROPOSES; the submission is private to platform administration
-- until a human administrator approves or rejects it. Publishing approved
-- content is a separate explicit owner action. Nothing existing is modified
-- or deleted; no content is published by this table alone.

CREATE TABLE IF NOT EXISTS "AcademicContribution" (
  "id"                 TEXT PRIMARY KEY,
  "kind"               TEXT NOT NULL,
  "status"             TEXT NOT NULL DEFAULT 'submitted',
  "title"              TEXT NOT NULL,
  "payload"            JSONB NOT NULL DEFAULT '{}',
  "justification"      TEXT,
  "body"               TEXT,
  "targetRef"          TEXT,
  "currentExcerpt"     TEXT,
  "proposedCorrection" TEXT,
  "proposedById"       TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  "proposedByEmail"    TEXT,
  "reviewedById"       TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  "reviewedByEmail"    TEXT,
  "decisionNote"       TEXT,
  "decidedAt"          TIMESTAMP(3),
  "publishedAt"        TIMESTAMP(3),
  "publishedRevisionId" TEXT,
  "createdAt"          TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"          TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AcademicContribution_kind_check"
    CHECK ("kind" IN ('course-proposal', 'subject-proposal', 'module-proposal', 'topic-proposal', 'study-material', 'correction')),
  CONSTRAINT "AcademicContribution_status_check"
    CHECK ("status" IN ('submitted', 'under-review', 'approved', 'rejected'))
);

CREATE INDEX IF NOT EXISTS "AcademicContribution_status_createdAt_idx"
  ON "AcademicContribution"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "AcademicContribution_kind_status_idx"
  ON "AcademicContribution"("kind", "status");
CREATE INDEX IF NOT EXISTS "AcademicContribution_proposedById_createdAt_idx"
  ON "AcademicContribution"("proposedById", "createdAt");
