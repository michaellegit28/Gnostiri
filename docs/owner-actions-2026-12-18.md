# Owner actions — 2026-12-18 (Phase 1 production DB check)

Read-only inspection of production (Supabase project `djkdszhhajsakwpxaznu`) on 2026-12-18 found
one Phase 1 migration that is **not applied**:

- `prisma/migrations/20261217130000_content_review_governance/migration.sql`

Confirmed present in production:

- `CourseEnrollment`, `CourseTransfer`, `AdminAccessAudit`, `ContentRevision`
- `Payment`, `Invoice`, `QuestionSetDraft`
- Storage bucket `avatars` (public, 5 MB limit) with policies:
  `avatar reads are public`, `avatar writes are own-folder`, `avatar updates are own-folder`

Why the missing migration matters: merged code in `src/app/admin/content-reports/page.tsx`
reads `ContentReport.severity`, `source`, `suggestedFix` and `evidence` through Prisma. The table
in production currently has only the older columns, so the admin reports queue will error until
the SQL below is run. It is additive and non-destructive; existing reports keep working.

## Paste into the Supabase SQL editor (run once, safe to re-run)

```sql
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
```

## Verify after running (read-only)

```sql
select column_name, data_type, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name = 'ContentReport'
  and column_name in ('severity', 'source', 'suggestedFix', 'evidence')
order by column_name;

select indexname
from pg_indexes
where schemaname = 'public'
  and tablename = 'ContentReport'
  and indexname in (
    'ContentReport_severity_createdAt_idx',
    'ContentReport_source_createdAt_idx'
  )
order by indexname;
```

Expected: 4 rows (`evidence` jsonb, `severity` text, `source` text default `'learner-report'`,
`suggestedFix` text) and 2 index rows.

## Still owner-side configuration (unchanged, not DB SQL)

- `CRON_SECRET` unset in Vercel for the reminder cron.
- AI tutor provider is still answering `410 Gone`; swap `OPENAI_BASE_URL` / model / key.
- Live payment provider credentials absent.
- Chat-shared PAT / Vercel / Supabase / Atria / Firebase credentials need rotation.
- Free-drill allowance number still undecided.
