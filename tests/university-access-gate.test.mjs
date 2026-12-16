// University content may not be read before access has been resolved.
//
// The defect this pins: five university pages ran `prisma.course.findFirst`
// BEFORE any auth call, so `/university/{course}/lessons/{lesson}` rendered
// the full lesson body to an anonymous visitor. This is a source-order
// contract because the ordering is the actual bug — adding an auth call
// after the content has been fetched is not a fix.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

const PAGES = [
  "src/app/university/page.tsx",
  "src/app/university/[course]/page.tsx",
  "src/app/university/[course]/lessons/[lesson]/page.tsx",
  "src/app/university/[course]/concepts/page.tsx",
  "src/app/university/[course]/exams/page.tsx",
];

function firstIndex(source, patterns) {
  const matches = patterns.map((pattern) => {
    const found = pattern.exec(source);
    return found ? found.index : Number.POSITIVE_INFINITY;
  });
  return Math.min(...matches);
}

test("every university page resolves access before it reads a course", () => {
  for (const file of PAGES) {
    const src = q(file);

    const gateIndex = firstIndex(src, [/await\s+requireUniversityReader/, /await\s+requireUniversityCourse/, /await\s+getCurrentUser/]);
    const dataIndex = firstIndex(src, [/await\s+prisma\.course\b/, /await\s+prisma\.courseLesson\b/]);

    assert.ok(
      Number.isFinite(gateIndex),
      `${file} resolves no access before reading course data`,
    );
    assert.ok(
      gateIndex < dataIndex,
      `${file} reads course data at byte ${dataIndex} before resolving access at byte ${gateIndex}`,
    );
  }
});

test("the access resolver rejects an anonymous caller by redirecting to sign-in", () => {
  const src = q("src/lib/university-access.ts");
  assert.match(src, /getCurrentUser/, "it resolves the signed-in learner");
  assert.match(src, /redirect\(/, "an anonymous caller never reaches the read path");
  assert.match(src, /\/login/, "and the destination is sign-in");
});