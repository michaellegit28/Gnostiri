// /cbt/session could not build a paper — what the learner is told.
//
// Live verification found this: a learner who landed on /cbt/session without
// subjects was shown a machine-facing API error string as a sentence. The
// heading said "This sitting can't be built yet" and the line under it read
// "subjects required for practice." — an internal error code with a full stop
// appended. A learner cannot act on that.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

/** Every code buildCbtSession can answer with. */
function builderErrorCodes() {
  const source = q("src/lib/cbt/session.ts");
  const codes = new Set();
  for (const match of source.matchAll(/error:\s*"([^"]+)"/g)) codes.add(match[1]);
  return [...codes];
}

test("the session page never renders a raw build error at the learner", () => {
  // Comments are not shipped to the learner — an explanatory comment naming
  // the bug is good practice. Only the JSX that renders is held to this.
  const raw = q("src/app/cbt/session/page.tsx");
  const page = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(
    page,
    /\{result\.error\}/,
    "the page must not interpolate the internal error string into JSX"
  );
  for (const code of builderErrorCodes()) {
    assert.doesNotMatch(
      page,
      new RegExp(code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
      `"${code}" is an internal code; page.tsx must not render it`
    );
  }
});

test("every code the builder can return has a mapped learner sentence", () => {
  const codes = builderErrorCodes();
  assert.ok(codes.length >= 5, `expected the builder's error catalogue, found ${codes.length}`);

  const ui = q("src/lib/cbt/ui.ts");
  for (const code of codes) {
    // The code belongs to the map as a case label — that is the mapping.
    assert.match(
      ui,
      new RegExp(`case\\s+"${code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`),
      `sittingErrorCopy must map "${code}"`
    );
  }
  // An unmapped code must still get an honest sentence, never a blank line.
  assert.match(ui, /default:/, "the map has a default so no code renders empty");
  assert.match(ui, /Something went wrong/, "the default copy is honest about a failure");
});

test("the learner copy states what to do next, in plain words", () => {
  const ui = q("src/lib/cbt/ui.ts");
  // A sentence, not a code: each mapped copy has a title a learner reads.
  for (const title of [
    "Pick the subjects you want to practise",
    "This board needs more subjects for a full exam",
    "No questions in those subjects yet",
    "No full exam for this board yet",
    "That exam board isn't available",
    "Those review topics aren't part of this practice",
  ]) {
    assert.ok(ui.includes(title), `expected learner copy to include "${title}"`);
  }
  // And every copy carries the action back to a door the learner can use.
  const copies = ui.slice(ui.indexOf("export function sittingErrorCopy"));
  const ctaCount = (copies.match(/ctaHref:/g) || []).length;
  assert.ok(ctaCount >= 6, `expected a ctaHref per mapped copy, found ${ctaCount}`);
});

test("the copy takes the learner to a door that can actually fix it", () => {
  const page = q("src/app/cbt/session/page.tsx");
  assert.match(page, /copy\.ctaHref/, "the error state links somewhere");
  assert.match(page, /CBT\.primaryBtn/, "the door is the primary action, not a ghost link");
});