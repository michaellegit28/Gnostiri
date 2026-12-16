// Answer keys and authored explanations are the asset being protected.
//
// Two routes used to build the full keyed result BEFORE resolving the caller:
// `/api/papers/[paperId]/attempt` returned correctAnswer + explanation for any
// anonymous caller, and `/api/cbt/submit` revealed the key for any question the
// caller mentioned answering. This pins the ordering and the reveal boundary.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("a paper attempt resolves the caller before it builds keyed results", () => {
  const src = q("src/app/api/papers/[paperId]/attempt/route.ts");
  const userIndex = src.indexOf("await getCurrentUser()");
  const resultsIndex = src.indexOf("const results = questions.map");

  assert.ok(userIndex >= 0, "the paper attempt route must resolve the caller");
  assert.ok(resultsIndex >= 0, "the paper attempt route must grade results");
  assert.ok(
    userIndex < resultsIndex,
    `getCurrentUser is at ${userIndex} but keyed results are built at ${resultsIndex}`,
  );
  assert.match(
    src,
    /if \(!user\) return NextResponse\.json\([^)]*Authentication required/,
    "an anonymous caller must be rejected before any key is graded or returned",
  );
});

test("CBT reveals keys and explanations only to a resolved caller", () => {
  const src = q("src/app/api/cbt/submit/route.ts");
  const userIndex = src.indexOf("await getCurrentUser()");
  const reviewIndex = src.indexOf("review.push(");

  assert.ok(userIndex >= 0, "CBT submit must resolve the caller");
  assert.ok(reviewIndex >= 0, "CBT submit builds a review payload");
  assert.ok(
    userIndex < reviewIndex,
    `getCurrentUser is at ${userIndex} but the keyed review starts at ${reviewIndex}`,
  );

  // The reveal is a decision, not a comment: an anonymous sitting may receive
  // scoring without the scheme, never the scheme itself.
  assert.match(
    src,
    /const\s+revealToCaller\s*=\s*Boolean\(cbtUser\)/,
    "CBT must decide whether the caller may see the scheme",
  );
  assert.match(
    src,
    /if \(revealToCaller\)\s*\{[\s\S]*?review\.push\(/,
    "the keyed review must be built only when the caller may see it",
  );
});