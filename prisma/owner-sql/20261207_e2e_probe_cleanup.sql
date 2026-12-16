-- Remove the throwaway live-verification probe accounts (2026-12-07).
--
-- Why this file exists: verifying the review-queue tranche (#234) and the
-- sitting-error-copy fix (#235) in a real browser against production required
-- reaching the signed-in surfaces (Today, /progress, /cbt/drill, /cbt/setup),
-- so disposable accounts were created. Their Supabase Auth users were deleted
-- through the Auth admin API; the app-database rows cannot be removed from the
-- build box because neither the direct DB host nor the pooler resolves there
-- (rule 7/8: the app DB is owner-side).
--
-- Run in the Supabase SQL editor. Idempotent: matches only the exact probe
-- emails below, nothing else.
--
-- IMPORTANT ordering lesson from 2026-12-05, repeated here on purpose:
-- AnalyticsEvent.userId is ON DELETE SET NULL, not CASCADE, so those rows
-- survive the User delete and become orphans. They are removed explicitly
-- first. UserPreference and Profile cascade only in some migrations — safest
-- to name every table.
--
-- Verified after deletion (2026-12-07): 0 probe rows remain in Progress, so
-- these accounts never wrote topic progress. That is itself the finding —
-- before #234, no sitting in production history wrote topic-level Progress
-- rows. Only two highschool topic rows exist in the whole database and both
-- belong to the owner, from the per-topic quiz path.

DELETE FROM "AnalyticsEvent" WHERE "userId" IN (
  SELECT id FROM "User" WHERE email IN (
    'rqprobe+1796681212143@gnostiri.test',
    'rq2_1796682267491@gnostiri.test',
    'rq3_1796682419935@gnostiri.test'
  )
);

DELETE FROM "UserPreference" WHERE "userId" IN (
  SELECT id FROM "User" WHERE email IN (
    'rqprobe+1796681212143@gnostiri.test',
    'rq2_1796682267491@gnostiri.test',
    'rq3_1796682419935@gnostiri.test'
  )
);

DELETE FROM "Progress" WHERE "userId" IN (
  SELECT id FROM "User" WHERE email IN (
    'rqprobe+1796681212143@gnostiri.test',
    'rq2_1796682267491@gnostiri.test',
    'rq3_1796682419935@gnostiri.test'
  )
);

DELETE FROM "Profile" WHERE "userId" IN (
  SELECT id FROM "User" WHERE email IN (
    'rqprobe+1796681212143@gnostiri.test',
    'rq2_1796682267491@gnostiri.test',
    'rq3_1796682419935@gnostiri.test'
  )
);

DELETE FROM "User" WHERE email IN (
  'rqprobe+1796681212143@gnostiri.test',
  'rq2_1796682267491@gnostiri.test',
  'rq3_1796682419935@gnostiri.test'
);