-- Security advisory: "RLS Disabled in Public" (6 critical findings).
--
-- Tables in the public schema are reachable through Supabase's REST API with the
-- public anon key. Row Level Security is the gate on that path. Seventy of the
-- seventy-six public tables already have it; six were added without it:
--   AiAssessment, AiAssessmentAttempt, AiCorrection, AiNote,
--   AiTranscriptionSession, BattlePlan
--
-- Safe for the app: Prisma connects as the postgres role, which bypasses RLS,
-- and the app never reads these tables through the REST API (its Supabase
-- client is auth-only — AuthContext, the auth callback, lib/auth). The other
-- seventy tables prove the pattern: RLS enabled, zero policies, app unaffected.
--
-- Run in the Supabase SQL editor. Idempotent: safe to re-run, and it also
-- catches any FUTURE public table created without RLS.

DO $$
DECLARE
  t text;
  enabled int := 0;
BEGIN
  FOR t IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND c.relrowsecurity = false
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
    RAISE NOTICE 'RLS enabled on public.%', t;
    enabled := enabled + 1;
  END LOOP;
  RAISE NOTICE 'done - % table(s) now protected', enabled;
END $$;

-- Verify — this must return zero rows:
SELECT c.relname AS still_exposed
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relrowsecurity = false;

-- If a table ever NEEDS anon/authenticated REST access, it gets an explicit
-- policy at that time:
--   CREATE POLICY "public read" ON public.<table> FOR SELECT TO anon USING (true);
