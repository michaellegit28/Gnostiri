// Competition cups must not cross study lanes.
//
// The create route never set `Competition.domain`, so every new cup defaulted
// to highschool regardless of the host's lane. The list/detail/join routes
// also ignored the caller's lane, so public cups from the other lane leaked
// into a lobby, and a private invite code could be redeemed cross-lane.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("hosting assigns the host's lane instead of defaulting to highschool", () => {
  const src = q("src/app/api/competitions/route.ts");
  assert.match(src, /resolveLearningDomain\(user\.id\)/, "the host's lane is resolved server-side");
  assert.match(src, /domain,/, "the create data carries that lane");
  assert.doesNotMatch(
    src,
    /domain:\s*"highschool"/,
    "the route must never hard-code a lane on the created cup",
  );
});

test("host eligibility uses the host's lane, not a hardcoded highschool check", () => {
  const eligibility = q("src/lib/competition.ts");
  assert.match(
    eligibility,
    /export async function evaluateLeagueEligibility\(\s*userId: string,\s*email\?: string \| null,\s*domain: LearningDomain/,
    "eligibility takes the caller's lane",
  );
  assert.match(
    eligibility,
    /hasPremiumAccess\(\{ id: userId, email \}, domain\)/,
    "the premium gate is lane-specific",
  );
  assert.doesNotMatch(eligibility, /hasPremiumAccess\(\{ id: userId, email \}, "highschool"\)/, "no hardcoded highschool premium gate");
});

test("the public lobby is lane-scoped; a member may still see their own cups", () => {
  const src = q("src/app/api/competitions/route.ts");
  assert.match(src, /const lane = await resolveLearningDomain\(user\?\.id\)/, "the active lane is resolved");
  assert.match(src, /visibility: "public", domain: lane/, "public cups are filtered by lane");
});

test("one cup and joining both refuse the other lane", () => {
  for (const file of [
    "src/app/api/competitions/[id]/route.ts",
    "src/app/api/competitions/join/route.ts",
  ]) {
    const src = q(file);
    assert.match(src, /resolveLearningDomain\(/, `${file} must resolve the caller's lane`);
    assert.match(
      src,
      /competition\.domain !== lane[\s\S]*?404|!isLaneMatch\(competition\.domain, lane\)[\s\S]*?404/,
      `${file} must 404 a cross-lane cup`,
    );
  }
});