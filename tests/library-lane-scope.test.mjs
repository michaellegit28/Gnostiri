// Library lane scope must match between the list and the artifact detail/adopt.
//
// The list route already scopes by the caller's lane. The detail and adopt
// routes did not read a lane at all, so one public artifact ID crossed lanes:
// an anonymous caller could read either lane's notes, and any signed-in caller
// could adopt across lanes and farm another lane's reward ledger.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("a document lane only matches the caller's resolved lane", async () => {
  const { isLaneMatch } = await import("../src/lib/learning-domain.ts");
  assert.equal(isLaneMatch("university", "university"), true);
  assert.equal(isLaneMatch("highschool", "university"), false);
  assert.equal(isLaneMatch("university", "highschool"), false);
  assert.equal(isLaneMatch("extras", "university"), false);
});

test("the artifact detail resolves the caller's lane and 404s on mismatch", () => {
  const src = q("src/app/api/library/[id]/route.ts");
  assert.match(src, /resolveLearningDomain\(/, "the detail route must resolve the active lane");
  assert.match(src, /isLaneMatch\(document\.domain,/, "it must compare the document's lane");
  assert.match(
    src,
    /!isLaneMatch\(document\.domain, \w+\)[\s\S]*?404/,
    "a cross-lane artifact must be invisible, not readable",
  );
});

test("adoption resolves the caller's lane and refuses cross-lane artifacts", () => {
  const src = q("src/app/api/library/[id]/adopt/route.ts");
  assert.match(src, /resolveLearningDomain\(/, "adoption must resolve the active lane");
  assert.match(src, /isLaneMatch\(document\.domain,/, "it must compare the document's lane");
  assert.match(
    src,
    /!isLaneMatch\(document\.domain, \w+\)[\s\S]*?404/,
    "a cross-lane artifact must fail before any rows are copied",
  );
});