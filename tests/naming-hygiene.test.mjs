// Contract tests for naming + dead-code hygiene (the perfection sweep).
//
// GSE is the High School exam; GPE is the University exam. A surface that
// names the wrong brand is a bug a learner sees. Dead components with no
// importers are deleted, not left to rot.

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

test("the PWA shortcuts name the right exam brand", () => {
  const manifest = q("src/app/manifest.ts");
  // /highschool/exams is the High School Examination Centre — GSE, never GPE.
  assert.match(manifest, /name: `\$\{GSE\} papers`, short_name: GSE, url: "\/highschool\/exams"/, "the HS shortcut is labelled GSE");
  assert.doesNotMatch(manifest, /GPE papers|short_name: "GPE"/, "no GPE label on a High School destination");
});

test("the practice hub metadata names the High School exam correctly", () => {
  const page = q("src/app/practice/page.tsx");
  assert.match(page, /Timed CBT, GSE past papers, and university course exam halls\./, "GSE for the HS surface");
  assert.doesNotMatch(page, /GPE past papers/, "and GPE never appears on a High School surface");
});

test("dead dashboard components are deleted, not left imported", () => {
  for (const dead of ["src/components/dashboard/QuickLinks.tsx", "src/components/dashboard/TutorShortcut.tsx"]) {
    assert.ok(!existsSync(ROOT + dead), `${dead} is deleted`);
  }
  // Nothing still references them (Home's negative assertions may name them as
  // "never appears" guards — that is fine).
  for (const file of ["src/app/page.tsx"]) {
    assert.doesNotMatch(q(file), /import.*(QuickLinks|TutorShortcut)/, `${file} imports no dead component`);
  }
});

test("no stale Battle Plan wording survives in user-visible copy", () => {
  for (const file of ["src/app/battle-plan/page.tsx", "src/app/battle-plan/layout.tsx", "src/components/dashboard/TodaysPath.tsx"]) {
    const src = q(file);
    assert.doesNotMatch(src, /Battle Plan/, `${file} carries no 'Battle Plan' copy`);
  }
});