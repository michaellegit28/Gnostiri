-- Content review governance — additive only.
--
-- Learner reports need to carry a suspected/verified distinction, a triage
-- severity, the origin of the finding, a suggested correction and structured
-- evidence. Existing rows keep working: severity is nullable, source defaults
-- to the honest value, and no report data is deleted or rewritten.

ALTER TABLE "ContentReport" ADD COLUMN IF NOT EXISTS "severity" TEXT;
ALTER TABLE "ContentReport" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'learner-report';
ALTER TABLE "ContentReport" ADD COLUMN IF NOT EXISTS "suggestedFix" TEXT;
ALTER TABLE "ContentReport" ADD COLUMN IF NOT EXISTS "evidence" JSONB;

CREATE INDEX IF NOT EXISTS "ContentReport_severity_createdAt_idx" ON "ContentReport"("severity", "createdAt");
CREATE INDEX IF NOT EXISTS "ContentReport_source_createdAt_idx" ON "ContentReport"("source", "createdAt");