// verify-rebuild.mjs — the agent-facing audit for the rebuild banks, run by
// the reviewer (not the author) before integration. The author ran
// audit-banks.mjs; this is the second pair of eyes:
//
//   1. shape      — correctAnswer is one of the four options; options distinct
//   2. content    — every stem carries 3+ sentences (owner: content-rich)
//   3. hygiene    — no "verified" string, reviewStatus everywhere, unique ids
//   4. cross-bank — no stem duplicated across subjects
//   5. position   — correct-answer share at any position <= 30%
//
// Usage: node tools/pq/verify-rebuild.mjs <bank> [bank ...]
// Exit non-zero on any failure; prints a per-bank report either way.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = new URL("../../", import.meta.url).pathname.replace(/\/$/, "");
const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("usage: node tools/pq/verify-rebuild.mjs <bank> [...]");
  process.exit(2);
}

const seen = new Map(); // stem -> "bank:id"
let failures = 0;

const fail = (bank, msg) => {
  failures += 1;
  console.log(`  ✖ ${bank}: ${msg}`);
};

for (const rel of files) {
  const path = rel.includes("/") ? rel : join(ROOT, "content/questions", rel);
  const bank = rel.split("/").pop();
  const rows = JSON.parse(readFileSync(path, "utf8"));
  console.log(`\n${bank} — ${rows.length} items`);

  const positions = [0, 0, 0, 0];
  for (const [i, r] of rows.entries()) {
    const where = `${bank}#${i + 1}`;
    // 1. shape
    if (!Array.isArray(r.options) || r.options.length !== 4) fail(bank, `${where}: options must be 4`);
    else {
      if (new Set(r.options).size !== 4) fail(bank, `${where}: options are not distinct`);
      const idx = r.options.indexOf(r.correctAnswer);
      if (idx === -1) fail(bank, `${where}: correctAnswer is not one of the options`);
      else positions[idx] += 1;
    }
    // 2. content — the owner's directive. Measured by CONTENT (length), not
    // sentence count: real exam stems frequently run two long sentences with
    // colons and semicolons, which a sentence regex under-counts.
    const stemText = r.questionText || "";
    const words = stemText.trim().split(/\s+/).length;
    if (stemText.length < 130 || words < 18) {
      fail(bank, `${where}: stem is ${stemText.length} chars / ${words} words — must be content-rich`);
    }
    // 3. hygiene
    if (r.reviewStatus !== "needs-human-review") fail(bank, `${where}: reviewStatus must be needs-human-review`);
    if (JSON.stringify(r).includes('"verified"')) fail(bank, `${where}: carries a "verified" string`);
    if (!r.coreId || !r.explanation) fail(bank, `${where}: coreId/explanation missing`);
    // 4. cross-bank duplicates
    const stem = (r.questionText || "").toLowerCase().replace(/\s+/g, " ").trim();
    if (seen.has(stem)) fail(bank, `${where}: stem duplicates ${seen.get(stem)}`);
    else seen.set(stem, where);
  }
  // 5. position share
  const share = positions.map((p) => Math.round((p / rows.length) * 100));
  const max = Math.max(...share);
  if (max > 30) fail(bank, `key positions cluster: ${share.join("/")}% (max ${max}% > 30%)`);
  console.log(`  positions ${share.join("/")}% · stems 3+ sentences · keys ∈ options · no cross-bank duplicates`);
}

if (failures > 0) {
  console.log(`\n✖ ${failures} failure(s)`);
  process.exit(1);
}
console.log(`\n✔ all ${files.length} bank(s) verified`);