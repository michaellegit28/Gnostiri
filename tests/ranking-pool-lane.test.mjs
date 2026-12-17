// Ranking pools must not cross study lanes.
//
// The championship pool used to be tier-only, so a High School tier 4–6 pod
// drew university AssessmentItem stems while a University pool could fall
// back to the highschool bank. The lane now travels with the pool: each lane
// draws from its own bank, and the in-process cache is keyed by lane too.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("the championship pool takes the caller's lane", () => {
  const src = q("src/lib/ranking-pool.ts");
  assert.match(
    src,
    /export async function championshipPool\(tier: number, domain: LearningDomain\)/,
    "the pool is not a pure function of tier",
  );
  assert.match(
    src,
    /const cacheKey = `\$\{domain\}:\$\{tier\}`/,
    "the cache is lane-aware, so switching lanes cannot reuse a pool",
  );
});

test("each lane's bank is scoped to that lane", () => {
  const src = q("src/lib/ranking-pool.ts");
  assert.match(src, /domain: "highschool"/, "the question bank stays High School");
  assert.match(
    src,
    /course:\s*\{\s*is:\s*\{\s*domain:\s*"university",\s*isPublished:\s*true\s*\}\s*\}/,
    "the assessment bank is University-only and published-only",
  );
});

test("pod session and submit pass their season's lane into the pool", () => {
  for (const file of [
    "src/app/api/ranking/pods/[matchId]/session/route.ts",
    "src/app/api/ranking/pods/[matchId]/submit/route.ts",
  ]) {
    const src = q(file);
    assert.match(src, /championshipPool\([^)]*domain/, `${file} must use the lane-scoped pool`);
    assert.match(src, /season:\s*\{\s*select:\s*\{\s*domain:\s*true\s*\}\s*\}/, `${file} must read the season's lane`);
  }
});