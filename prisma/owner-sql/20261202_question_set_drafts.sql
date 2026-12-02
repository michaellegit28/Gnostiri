-- Question-set drafts — the board-registration flow (owner directive:
-- "a questions download can also register itself as a new board exam if there
-- is no board exam it can merge with").
--
-- Design on record: a premium user may DRAFT a set from an upload. The draft is
-- PRIVATE to its uploader, every row ships as needs-human-review, and it is
-- invisible to every other student until an admin promotes it. Promotion is
-- the only path from draft to the shared catalogue, so junk cannot enter the
-- live bank by upload alone.

CREATE TABLE IF NOT EXISTS "QuestionSetDraft" (
  "id"                TEXT PRIMARY KEY,
  "userId"            TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "title"             TEXT NOT NULL,
  "proposedBoardSlug" TEXT NOT NULL,
  "proposedBoardName" TEXT NOT NULL DEFAULT '',
  "subjectSlug"       TEXT NOT NULL,
  "status"            TEXT NOT NULL DEFAULT 'submitted', -- submitted | approved | rejected
  "rowCount"          INTEGER NOT NULL DEFAULT 0,
  "rows"              JSONB NOT NULL,
  "reviewNote"        TEXT,
  "reviewedBy"        TEXT,
  "reviewedAt"        TIMESTAMP(3),
  "createdAt"         TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"         TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "QuestionSetDraft_userId_idx"    ON "QuestionSetDraft"("userId");
CREATE INDEX IF NOT EXISTS "QuestionSetDraft_status_idx"    ON "QuestionSetDraft"("status", "createdAt");

-- The draft table carries no public read path of its own: every query is
-- scoped by userId (the owner) or by the admin review gate, so it needs no RLS
-- policy — but it is still protected like every other public table.
ALTER TABLE "QuestionSetDraft" ENABLE ROW LEVEL SECURITY;

-- Verify:
SELECT count(*) AS drafts FROM "QuestionSetDraft";
