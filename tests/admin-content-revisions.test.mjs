// Admin content-version history.
//
// Reversal is only useful if an administrator can SEE the history. This page is
// read-mostly: it lists append-only revisions, shows who changed what and why,
// and routes reversal through the existing admin API. It never edits or deletes
// history from the browser.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("the revision history is a server-side admin surface", () => {
  const src = q("src/app/admin/content-revisions/page.tsx");
  assert.doesNotMatch(src, /^["']use client["']/m, "the admin gate and history read stay server-side");
  assert.match(src, /requireAdmin\(\)/, "it must consult the admin allowlist");
  assert.match(src, /contentRevision\.findMany\(/, "it reads the append-only history");
  assert.match(src, /REVERSIBLE_TARGETS/, "supported reversal targets are declared in one place");
  for (const target of ["question", "lesson", "course", "courseModule", "assessmentItem"]) {
    assert.ok(src.includes(`"${target}"`), `${target} is a supported reversal target`);
  }
});

test("the page shows enough history to audit a reversal", () => {
  const src = q("src/app/admin/content-revisions/page.tsx");
  assert.match(src, /targetType/, "which content kind");
  assert.match(src, /targetId/, "which content row");
  assert.match(src, /version/, "which revision");
  assert.match(src, /restoredFromVersion/, "whether it was a reversal");
  assert.match(src, /changedByEmail|changedById/, "who changed it");
  assert.match(src, /reason/, "why it changed");
  assert.match(src, /createdAt/, "when it changed");
});

test("reversal routes through the existing admin API, never a browser write", () => {
  const index = q("src/app/admin/page.tsx");
  assert.match(index, /href: "\/admin\/content-revisions"/, "the admin index links to content history");
  const review = q("src/app/admin/review/page.tsx");
  assert.match(review, /href="\/admin\/content-revisions"/, "the review centre links to content history");

  const page = q("src/app/admin/content-revisions/page.tsx");
  assert.match(page, /<RevertButton/, "the page delegates reversal to the control");
  assert.doesNotMatch(page, /contentRevision\.update\(/, "history is never edited from the page");
  assert.doesNotMatch(page, /contentRevision\.delete\(/, "history is never deleted from the page");

  const control = q("src/app/admin/content-revisions/RevertButton.tsx");
  for (const [route] of [
    "/api/admin/content/questions/",
    "/api/admin/content/lessons/",
    "/api/admin/content/courses/",
    "/api/admin/content/course-modules/",
    "/api/admin/content/assessment-items/",
  ]) {
    assert.match(control, new RegExp(route.replace(/\//g, "\\/")), `${route} reversal uses the admin route`);
  }
  assert.doesNotMatch(control, /contentRevision\.create\(/, "the browser never writes history directly");
  assert.doesNotMatch(control, /question\.update\(/, "the browser never updates live content directly");
});