-- Lane-scoped competition seasons (owner directive: nothing shared).
--
-- Additive and idempotent: adds the lane column to Season and indexes the
-- lane+status lookup the ladder makes. Existing seasons keep their history
-- under the default lane ('highschool') and stay visible there. If your live
-- seasons belong to University, re-tag them in the SQL editor:
--   UPDATE "Season" SET "domain" = 'university' WHERE slug IN (...);

ALTER TABLE "Season" ADD COLUMN IF NOT EXISTS "domain" "AppDomain" NOT NULL DEFAULT 'highschool';

CREATE INDEX IF NOT EXISTS "Season_domain_status_idx" ON "Season"("domain", "status");