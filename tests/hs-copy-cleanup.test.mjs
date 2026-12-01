// Contract tests for the High School cleanup (owner review).
//
// One door per destination, and no "lane" vocabulary in user-visible copy —
// the word made the product sound like the lanes were quarantined sections
// rather than simply High School and University.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

test("/highschool collapses into the Examination Centre (route-level redirect)", () => {
  const config = q("next.config.mjs");
  assert.match(config, /source: "\/highschool", destination: "\/highschool\/exams", permanent: true/, "one door per destination");
  const page = q("src/app/highschool/page.tsx");
  assert.match(page, /redirect\("\/highschool\/exams"\)/, "and the page itself redirects as a fallback");
});

test("the Study hub carries no duplicate High School door", () => {
  const page = q("src/app/study/page.tsx");
  assert.doesNotMatch(page, /href: "\/highschool"/, "no second hub card");
  assert.match(page, /href: "\/highschool\/study"/, "textbook study stays — it IS the study surface");
  // Exam halls and Timed CBT are PRACTICE surfaces — they live on /practice now.
  for (const href of ["/highschool/exams", "/cbt"]) {
    assert.doesNotMatch(page, new RegExp(`href: "${href}"`), `${href} moved to the practice hub`);
  }
  const practice = q("src/components/practice/practice-cards.ts");
  assert.match(practice, /href: "\/highschool\/exams"/, "the exam halls live on Practice");
  assert.match(practice, /href: "\/cbt"/, "and so does Timed CBT");
});

test("no 'lane' vocabulary in user-visible copy", () => {
  const files = [
    "src/app/study/page.tsx",
    "src/app/university/ai/page.tsx",
    "src/components/practice/PracticeGrid.tsx",
    "src/components/settings/LearningDomainControls.tsx",
    "src/components/chrome/LaneDropdown.tsx",
    "src/components/dashboard/UniversityToday.tsx",
    "src/lib/feature-tour.ts",
  ];
  for (const file of files) {
    const src = q(file);
    // Strip comments and code identifiers — only rendered strings count.
    const rendered = src
      .split("\n")
      .filter((line) => !line.trim().startsWith("*") && !line.trim().startsWith("//") && !line.trim().startsWith("/*"))
      .join("\n")
      .replace(/\bstudy lane\b|\blearning lane\b|\byour lane\b|\bthe lane\b|\bTwo lanes\b|\bAI lane\b/gi, "");
    const leftover = rendered.match(/\blanes?\b/i);
    assert.ok(!leftover, `${file} still says "lane" in rendered copy`);
  }
});

test("the toggle vocabulary is 'High School or University' everywhere it is visible", () => {
  assert.match(q("src/components/chrome/LaneDropdown.tsx"), /aria-label="Choose High School or University"/, "the menu dropdown");
  assert.match(q("src/components/settings/LearningDomainControls.tsx"), /High School or University/, "settings");
  assert.match(q("src/lib/feature-tour.ts"), /Switch any time from the menu or Settings\./, "the tour");
  // Owner directive (2026-12-01): nothing outside the menu and Settings may
  // lead a user toward the toggle — the practice hub used to spell out where
  // the switch lived, and that direction was the thing to remove.
  assert.doesNotMatch(q("src/components/practice/PracticeGrid.tsx"), /learning-domain-settings|Switch between High School and University/i, "the practice hub carries no lane-switch wayfinding");
});

test("the Study hub reads as an app, not a taxonomy", () => {
  const page = q("src/app/study/page.tsx");
  assert.match(page, />Study<\/h1>/, "the title is simply 'Study'");
  assert.match(page, /label: domainLabel\(domain\)/, "the section header names the school type");
  assert.doesNotMatch(page, /Your study lane|Your lane —/, "no 'lane' framing in the hub");
});