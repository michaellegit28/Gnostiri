-- Content versioning — additive only.
--
-- This is history, not a live-row mirror. Nothing here deletes or rewrites
-- content; an apply step reads a snapshot forward. Learner attempt answers
-- (QuizAttempt / PaperAttempt / PracticeSession / AssessmentSession) are never
-- touched by this table.

CREATE TABLE IF NOT EXISTS "ContentRevision" (
  "id"                  TEXT PRIMARY KEY,
  "targetType"          TEXT NOT NULL,
  "targetId"            TEXT NOT NULL,
  "version"             INTEGER NOT NULL,
  "snapshot"            JSONB NOT NULL,
  "restoredFromVersion" INTEGER,
  "changedById"         TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  "changedByEmail"      TEXT,
  "reason"              TEXT,
  "createdAt"           TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ContentRevision_version_check" CHECK ("version" > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS "ContentRevision_target_version_key"
  ON "ContentRevision"("targetType", "targetId", "version");

CREATE INDEX IF NOT EXISTS "ContentRevision_target_createdAt_idx"
  ON "ContentRevision"("targetType", "targetId", "createdAt");

CREATE INDEX IF NOT EXISTS "ContentRevision_changedById_idx"
  ON "ContentRevision"("changedById");