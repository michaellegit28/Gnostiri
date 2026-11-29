// Contract tests for lane-scoped CONTENT: the Public Library and Compete.
//
// Owner directive: "nothing should be shared". The Library and the ranking
// seasons were the last two surfaces whose data crossed lanes. The lane
// columns come from an owner-applied migration (see
// prisma/migrations/20261128140000_lane_scope_compete + the pre-existing
// StudyDocument.domain), so every reader carries a pre-migration fallback.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

test("Season carries a lane column and the migration is additive + idempotent", () => {
  const schema = q("prisma/schema.prisma");
  const start = schema.indexOf("model Season {");
  const season = schema.slice(start, schema.indexOf("\nmodel ", start + 1));
  assert.match(season, /domain\s+AppDomain/, "a season belongs to exactly one lane");
  assert.match(season, /@@index\(\[domain, status\]\)/, "the lane+status lookup is indexed");

  const sql = q("prisma/migrations/20261128140000_lane_scope_compete/migration.sql");
  assert.match(sql, /ALTER TABLE "Season" ADD COLUMN IF NOT EXISTS "domain" "AppDomain"/, "the column is added idempotently");
  assert.match(sql, /CREATE INDEX IF NOT EXISTS "Season_domain_status_idx"/, "the index is created idempotently");
  assert.doesNotMatch(sql, /DROP TABLE|DROP COLUMN|TRUNCATE/, "no destructive statement touches existing seasons");
});

test("the Public Library browses only the requester's lane", () => {
  const src = q("src/app/api/library/route.ts");
  assert.match(src, /resolveLearningDomain\(user\?\.id\)/, "the browse resolves the requester's lane");
  assert.match(src, /visibility: "public", status: "ready", domain/, "and filters the public list by it");
  assert.match(src, /Pre-migration compatibility/, "with an honest fallback until the owner applies the SQL");
});

test("desk uploads are tagged with the uploader's lane (no hardcoded lane)", () => {
  const src = q("src/app/api/documents/route.ts");
  assert.doesNotMatch(src, /domain: "highschool" as AppDomain/, "the hardcoded lane is gone");
  assert.match(src, /const domain = await resolveLearningDomain\(user\.id\)/, "uploads take the uploader's lane");
  assert.match(src, /where: \{ contentHash: hash, domain \}/, "the dedupe cohort is lane-scoped");
  assert.match(src, /never falls back across lanes/, "an empty same-lane result never adopts a cross-lane artifact");
});

test("the ranking season is lane-scoped end to end", () => {
  const pool = q("src/lib/ranking-pool.ts");
  assert.match(pool, /activeSeason\(domain: LearningDomain = "highschool"\)/, "the ladder season resolves per lane");
  assert.match(pool, /seasonSlugFor\(dates\.slug, domain\)/, "each lane gets its own season slug");
  assert.match(pool, /create: \{[\s\S]{0,120}domain \}/, "a created season is tagged with its lane");
  assert.match(pool, /where: \{ status: "active", domain \}/, "reads filter by lane");

  for (const route of ["src/app/api/ranking/queue/route.ts", "src/app/api/ranking/state/route.ts"]) {
    assert.match(q(route), /activeSeason\(\s*learningDomain|activeSeason\(await resolveLearningDomain\(user\.id\)\)/, `${route} joins the member's own lane season`);
  }
});

test("the season readers (league lobby, seasons page, ranking widget) are lane-scoped", () => {
  assert.match(q("src/app/league/page.tsx"), /activeSeasonFor\(learningDomain\)/, "the lobby names the viewer's lane season");
  assert.match(q("src/app/league/seasons/page.tsx"), /where: \{ domain: learningDomain \}/, "the season list is filtered by lane");
  assert.match(q("src/components/dashboard/LeagueStatusWidget.tsx"), /activeSeasonFor\(await resolveLearningDomain\(user\.id\)\)/, "the widget names the viewer's lane season");
});

test("the lane resolver is shared and server-only", () => {
  const src = q("src/lib/learning-domain-server.ts");
  assert.match(src, /export async function resolveLearningDomain/, "one resolver for every server surface");
  assert.match(src, /from ["']@\/lib\/db["']/, "it reads the profile — so it is server-only");
  assert.doesNotMatch(src, /^["']use client["']/m, "and never client-safe to import from a client component");
});