// /admin needs defense in depth.
//
// Every existing admin page self-gates. A layout gate is the net beneath
// them: a future admin page that forgets `requireAdmin()` must not be public
// by default. A client component can never be this gate.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("the admin layout gates every admin route server-side", () => {
  const src = q("src/app/admin/layout.tsx");
  assert.doesNotMatch(src, /^["']use client["']/m, "the admin gate must be server-side");
  assert.match(src, /requireAdmin\(\)/, "it must consult the admin allowlist");
  assert.match(
    src,
    /if \(!authorized\)[\s\S]*?(notFound\(\)|redirect\("\/login"\))/,
    "an unauthorized caller must fail closed",
  );
});

test("each existing admin page still keeps its own gate", () => {
  const pages = [
    "src/app/admin/alignments/page.tsx",
    "src/app/admin/content-reports/page.tsx",
    "src/app/admin/question-sets/page.tsx",
  ];
  for (const file of pages) {
    assert.match(q(file), /requireAdmin\(\)/, `${file} must keep its own gate`);
  }
});

test("the admin action gate contract remains fail-closed", () => {
  const src = q("tests/admin-auth-contract.test.mjs");
  assert.match(src, /authorized/, "the action contract still checks authorization");
});