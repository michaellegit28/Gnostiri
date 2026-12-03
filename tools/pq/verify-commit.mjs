#!/usr/bin/env node
/**
 * verify-commit.mjs — prove the commit you are about to push contains what the
 * PR will claim.
 *
 * Why this exists: PR #207 shipped only STATE.md. The PR title said "ONE mark
 * everywhere", the working tree contained the change, and the tests passed —
 * because every gate read the WORKING TREE, and my push guard only checked for
 * forbidden files (never for files I had simply forgotten to `git add`).
 *
 * A green test run on uncommitted work is not evidence of anything. This tool
 * closes that hole: it takes the paths a commit message names (or that you pass
 * explicitly) and asserts they are IN the commit, not in the working tree.
 *
 * Usage:
 *   node tools/pq/verify-commit.mjs <file> [<file> ...]   # assert these are in HEAD
 *   node tools/pq/verify-commit.mjs --strict              # also fail if HEAD's
 *                                                        # tree differs from the
 *                                                        # working tree at all
 * Exit non-zero on any mismatch.
 */

import { execSync } from "node:child_process";

const args = process.argv.slice(2);
const strict = args.includes("--strict");
const wanted = args.filter((a) => !a.startsWith("--"));

const sh = (cmd) => execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

// files changed in HEAD
const inHead = new Set(
  sh("git show --name-only --format= HEAD")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
);

// files that differ between HEAD and the working tree
const dirty = sh("git status --porcelain")
  .split("\n")
  .map((l) => l.trim())
  .filter(Boolean)
  .map((l) => l.replace(/^.{1,3}\s+/, "").replace(/^.* -> /, ""))
  .filter((f) => f && !f.startsWith("??"));

let failed = 0;

for (const f of wanted) {
  const ok = inHead.has(f);
  if (!ok) failed += 1;
  console.log(`  ${ok ? "✔" : "✖"} ${f} ${ok ? "is in HEAD" : "is NOT in HEAD"}`);
}

if (strict && dirty.length) {
  failed += 1;
  console.log(`\n  ✖ the working tree still differs from HEAD:`);
  for (const f of dirty) console.log(`      ${f}`);
}

console.log(
  failed
    ? `\nFAIL — ${failed} check(s). Stage the work, or amend the commit, before pushing.`
    : `\nOK — every named file is in the commit.`
);
process.exit(failed ? 1 : 0);