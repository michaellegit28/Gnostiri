// Operational health: the two credentials that fail SILENTLY.
//
// Found 2026-12-05/07: Upstash was rotated, and the new credentials answer 401.
// The tutor's daily-cap limiter answers `if (!response.ok) return 0` — a
// WRONGPASS is indistinguishable from "limiter not configured", so the free-tier
// cap of 5 questions/day is silently not enforced and every learner is told
// `remaining: 5` forever. Nothing in the app says anything is wrong.
//
// The rule this file asserts: a credential failure must be observable at a URL,
// not only by a learner being over-served.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("the health route reports the Upstash limiter credential", () => {
  const health = q("src/app/api/health/auth/route.ts");
  assert.match(health, /UPSTASH_REDIS_REST_URL/, "the health probe reads the limiter URL");
  assert.match(health, /UPSTASH_REDIS_REST_TOKEN/, "the health probe reads the limiter token");
  // A real probe, not an env-presence check: the credential must be exercised.
  assert.match(health, /\/ping|\/pipeline/, "the probe actually calls Upstash, not just checks presence");
  // An auth failure must be reported as its own state, never lumped with "unreachable".
  for (const state of ["rejected", "unreachable"]) {
    assert.match(health, new RegExp(state), `expected a "${state}" state in the probe`);
  }
});

test("the tutor limiter never fails silently on a bad credential", () => {
  const route = q("src/app/api/tutor/route.ts");
  // Whatever happens, the cap must not be quietly skipped.
  assert.match(
    route,
    /console\.(error|warn)/,
    "a limiter failure must log — a silent return 0 disabled the cap invisibly"
  );
  assert.doesNotMatch(
    route,
    /if \(!response\.ok\) return 0;?\s*$/m,
    "a bare `if (!response.ok) return 0` is the silent failure this file exists to ban"
  );
});

test("an unconfigured limiter is still distinguishable from a failing one", () => {
  const route = q("src/app/api/tutor/route.ts");
  // "not configured" is a legitimate deploy state (fail open, by design);
  // "configured but rejected" is a fault. They must not share a message.
  assert.match(route, /limiter not configured/, "the unconfigured case is named");
  assert.match(route, /not enforced/i, "the failing case is named differently from the unconfigured case");
});