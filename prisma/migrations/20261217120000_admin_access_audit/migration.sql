-- Admin access audit — additive only.
--
-- Approved admin writes already record their provenance. This table records
-- the opposite: attempts the gate refused. It is append-only and best-effort:
-- an audit write failure must never change an access decision.

CREATE TABLE IF NOT EXISTS "AdminAccessAudit" (
  "id"          TEXT PRIMARY KEY,
  "actorUserId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  "actorEmail"  TEXT,
  "authorized"  BOOLEAN NOT NULL DEFAULT false,
  "reason"      TEXT NOT NULL,
  "surface"     TEXT,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "AdminAccessAudit_authorized_createdAt_idx"
  ON "AdminAccessAudit"("authorized", "createdAt");