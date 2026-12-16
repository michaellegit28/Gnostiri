-- Compact verified probe cleanup — Supabase SQL editor.
-- Removes exactly the four verified probe accounts and their child rows.
-- Safe to re-run.

BEGIN;

CREATE TEMP TABLE probe_ids AS
SELECT id
FROM "User"
WHERE email IN (
  'e2e-probe@gnostiri-e2e.test',
  'rqprobe+1796681212143@gnostiri.test',
  'rq2_1796682267491@gnostiri.test',
  'rq3_1796682419935@gnostiri.test'
);

DELETE FROM "AnalyticsEvent"   WHERE "userId"     IN (SELECT id FROM probe_ids);
DELETE FROM "ContentReport"   WHERE "reporterId" IN (SELECT id FROM probe_ids);
DELETE FROM "LaunchToken"     WHERE "usedById"   IN (SELECT id FROM probe_ids);
DELETE FROM "UserPreference"  WHERE "userId"     IN (SELECT id FROM probe_ids);
DELETE FROM "Profile"         WHERE "userId"     IN (SELECT id FROM probe_ids);
DELETE FROM "Progress"        WHERE "userId"     IN (SELECT id FROM probe_ids);
DELETE FROM "User"            WHERE id           IN (SELECT id FROM probe_ids);

DROP TABLE probe_ids;

COMMIT;