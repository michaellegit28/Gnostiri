-- Remove the throwaway live-verification probe account.
--
-- Why this file exists: while verifying the #222/#223/#224 builds in a real
-- browser against production, a disposable account was created to reach the
-- signed-in surfaces (Today, Settings, CBT drill, Tutor). The Supabase Auth
-- user was deleted through the Auth admin API; the app-database rows cannot be
-- deleted from the build box because neither the direct DB host nor the
-- pooler resolves there (rule 7/8: the app DB is owner-side).
--
-- Run in the Supabase SQL editor. Idempotent: deletes only rows that match the
-- exact probe email, and nothing else.
--
-- Left behind by this file: nothing. It removes only the probe account's own
-- rows (User + Profile + its analytics events + its preferences). No learner
-- data, no question rows, no progress.
--
-- Updated 2026-12-05 (second live-verification round): the probe sat a real
-- JAMB paper, so it also left 39 AnalyticsEvent rows and one UserPreference
-- row. AnalyticsEvent.userId is ON DELETE SET NULL (not CASCADE), so those
-- rows would survive as orphans after the User row is deleted — they are
-- removed explicitly below, first.

DELETE FROM "AnalyticsEvent" WHERE "userId" IN (
  SELECT id FROM "User" WHERE email = 'e2e-probe@gnostiri-e2e.test'
);

DELETE FROM "Profile" WHERE "userId" IN (
  SELECT id FROM "User" WHERE email = 'e2e-probe@gnostiri-e2e.test'
);

DELETE FROM "User" WHERE email = 'e2e-probe@gnostiri-e2e.test';
