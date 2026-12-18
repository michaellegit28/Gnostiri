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
  assert.match(src, /targetType === "question"|targetType === "lesson"/, "supported reversal targets route to their admin API");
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
  const page = q("src/app/admin/content-revisions/page.tsx");
  assert.match(page, /<RevertButton/, "the page delegates reversal to the control");
  assert.doesNotMatch(page, /contentRevision\.update\(/, "history is never edited from the page");
  assert.doesNotMatch(page, /contentRevision\.delete\(/, "history is never deleted from the page");

  const control = q("src/app/admin/content-revisions/RevertButton.tsx");
  assert.match(control, /\/api\/admin\/content\/questions\//, "question reversal uses the admin route");
  assert.match(control, /\/api\/admin\/content\/lessons\//, "lesson reversal uses the admin route");
  assert.doesNotMatch(control, /contentRevision\.create\(/, "the browser never writes history directly");
  assert.doesNotMatch(control, /question\.update\(/, "the browser never updates live content directly");
});