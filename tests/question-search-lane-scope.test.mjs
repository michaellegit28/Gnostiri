// Question search must not trust the caller's chosen lane.
//
// The route used to read `?domain=` straight from the query string, so an
// anonymous caller could ask for University questions while sitting in a High
// School session (and vice-versa). The lane now comes from the session, and a
// requested lane that disagrees with it is refused.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");
const API = "src/app/api/questions/search/route.ts";

test("the lane comes from the session, not the query string", () => {
  const src = q(API);
  assert.match(src, /getCurrentUser\(\)/, "the caller is resolved");
  assert.match(src, /resolveLearningDomain\(/, "the active lane is resolved server-side");
  assert.match(
    src,
    /const activeDomain = user \? await resolveLearningDomain\(user\.id\) : "highschool"/,
    "an anonymous caller is pinned to High School, never a caller-chosen University lane",
  );
});

test("a requested lane that disagrees with the session is refused", () => {
  const src = q(API);
  assert.match(
    src,
    /domain !== activeDomain/,
    "the query lane may only agree with the resolved lane",
  );
  assert.match(
    src,
    /status: 404/,
    "a cross-lane search is not a result set",
  );
  assert.match(src, /where: \{[\s\S]{0,120}domain,/, "the query stays scoped by that lane");
});