// /admin needs one index door.
//
// The audit found `/admin` itself 404ing while sibling pages existed. This
// index is a door, not a second implementation: it routes to the existing
// admin surfaces and never duplicates their logic.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

const DESTINATIONS = [
  ["/admin/review", "Review centre"],
  ["/admin/content-reports", "Content reports"],
  ["/admin/content-revisions", "Content history"],
  ["/admin/academic-contributions", "Academic contributions"],
  ["/admin/question-sets", "Question sets"],
  ["/admin/alignments", "Alignments"],
];

test("the admin index is a server-side admin surface", () => {
  const src = q("src/app/admin/page.tsx");
  assert.doesNotMatch(src, /^["']use client["']/m, "the admin gate stays server-side");
  assert.match(src, /requireAdmin\(\)/, "it keeps its own gate, defense in depth under the layout");
});

test("the admin index routes to every existing admin surface exactly once", () => {
  const src = q("src/app/admin/page.tsx");
  for (const [href, label] of DESTINATIONS) {
    const count = src.split(`href: "${href}"`).length - 1;
    assert.equal(count, 1, `${label} door exists exactly once`);
  }
});

test("the admin index is reachable and accessible", () => {
  const src = q("src/app/admin/page.tsx");
  assert.match(src, /<nav[\s\S]*?aria-label="Admin sections"/, "the doors live in one labelled navigation");
  assert.match(src, /min-h-\[44px\]/, "every door keeps the 44px target");
  assert.match(src, /<h1/, "the index has a real heading");
});