// The landing page is the most public surface we own: it must never state a
// number the database disagrees with. The old hardcoded "5,997 JAMB questions"
// outlived the rebuild that re-seeded the bank to 3,300 — this test makes that
// class of drift impossible to ship silently.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");
const LANDING = "src/components/landing/Landing.tsx";
const HOME = "src/app/page.tsx";

test("the hero's question count comes from the bank, not a constant", () => {
  const home = q(HOME);
  assert.match(home, /countBoardQuestionsDirect\(/, "the home page counts the board's own tree");
  assert.match(home, /numbers=\{\{\s*jambQuestions/, "and hands it to the landing");
  const landing = q(LANDING);
  assert.match(landing, /jambQuestions/, "which reads it from props");
  // no hardcoded figure that could drift: a five-digit literal in the numbers
  // list is exactly what this test exists to catch
  assert.doesNotMatch(landing, /\b[1-9]\d{3,}\b/, "the landing carries no hardcoded bank figure");
});

test("the figures count up from the real value", () => {
  const landing = q(LANDING);
  assert.match(landing, /<StatCounter/, "a numeric figure animates");
  assert.ok(landing.includes('replace(/,/g, "")'), "parsing the commas back out before it rolls");
});

test("the hero carries the premium pieces without changing the words", () => {
  const landing = q(LANDING);
  assert.match(landing, /<GradientText/, "the accent words use the same gradient treatment as the exam centre");
  assert.match(landing, /<LandingCta>/, "the primary CTA is the magnetic one");
  assert.match(landing, /<GlowPanel/, "the demo card sits in the glow panel");
  // the headline must stay real text in the DOM — it is the page's h1
  assert.match(landing, /<h1[\s\S]*?Learn anything/, "and the h1 still reads as a heading");
  assert.match(landing, /One platform\./, "with the third line intact");
});

test("the magnetic CTA never fights a touch screen", () => {
  const cta = q("src/components/landing/LandingHero.tsx");
  assert.match(cta, /pointer: fine/, "the magnet is desktop-only");
  assert.match(cta, /useMotionOK/, "and Lite Mode / reduced-motion disable it");
  assert.match(cta, /href="\/login"/, "and it is still a plain link under the motion — no behaviour depends on the effect");
});