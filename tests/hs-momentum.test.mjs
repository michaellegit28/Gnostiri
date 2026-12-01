// Contract test for the High School rewards strip (the roadmap's HS Home
// rewards pass).
//
// The design constraints, each pinned here:
//   1. Home stays action-only — the momentum strip carries NO link or CTA of
//      its own; the plan hero above it remains the single "what now".
//   2. Real rows only — streak, stars, tier and badges come from Profile,
//      RankState, StarLedger and LeagueBadge. Nothing invented.
//   3. It degrades to nothing — a failed read returns null, so a rewards strip
//      can never be the thing that breaks the High School Home.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");
const STRIP = "src/components/dashboard/HighSchoolMomentum.tsx";
const HOME = "src/app/page.tsx";

test("the strip reads real rows, never invents a number", () => {
  const src = q(STRIP);
  assert.match(src, /prisma\.profile\.findUnique/, "the streak is the stored Profile.streak");
  assert.match(src, /prisma\.rankState\.findUnique/, "stars and tier come from RankState");
  assert.match(src, /prisma\.starLedger\.aggregate/, "the week's movement is summed from the ledger");
  assert.match(src, /prisma\.leagueBadge\.findFirst/, "badges come from LeagueBadge");
  assert.match(src, /catch \{\s*return null;/, "a failed read degrades to nothing — Home must never break");
  assert.doesNotMatch(src, /Math\.random|fake|mock|placeholder/i, "no invented values");
});

test("Home stays action-only: the strip carries no link, CTA or button", () => {
  const src = q(STRIP);
  assert.doesNotMatch(src, /<Link\b/, "no links — no second door on the Home screen");
  assert.doesNotMatch(src, /<a\b/, "and no anchors");
  assert.doesNotMatch(src, /<button\b/, "and no buttons");
  assert.doesNotMatch(src, /onClick/, "no handlers");
  // the progress bar is announced properly for assistive tech
  assert.match(src, /role="progressbar"/, "tier progress is a labelled progressbar");
  assert.match(src, /aria-label="Your momentum"/, "the strip names itself");
});

test("a fresh student sees no row of zeroes", () => {
  const src = q(STRIP);
  assert.match(src, /streak === 0 && stars === 0 && !latestBadge/, "an unearned account renders nothing");
});

test("no manipulative urgency — progress shown, never threatened", () => {
  // scan the RENDERED strings only — comments may name the phrases they forbid
  const raw = q(STRIP);
  const rendered = raw
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/[^\n]*/g, " ")
    .toLowerCase();
  for (const phrase of ["about to lose", "don't lose", "last chance", "hurry", "expires", "before it's gone"]) {
    assert.doesNotMatch(rendered, new RegExp(phrase), `no pressure copy: ${phrase}`);
  }
});

test("the strip is wired into the High School branch only", () => {
  const home = q(HOME);
  assert.match(home, /<HighSchoolMomentum userId=\{user\.id\} \/>/, "Home renders it");
  // and it sits in the High School branch, never the University one
  const uniBranch = home.slice(home.indexOf('domain === "university"'));
  assert.doesNotMatch(uniBranch.slice(0, uniBranch.indexOf("<WeekTimeline")), /HighSchoolMomentum/, "the University branch is untouched");
});