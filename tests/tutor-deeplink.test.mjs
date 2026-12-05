// Tutor deep-link + GSE item types — contract tests.
//
// 1. CBT review hands every question to the tutor via /tutor?question=<id>
//    (read with useQueryParam, never the banned search hook).
// 2. The tutor API returns a 503 with notConfigured — never a 500 — when no AI
//    provider is connected (owner plugs one in later: OPENAI_API_KEY +
//    OPENAI_BASE_URL + OPENAI_TUTOR_MODEL, no code change).
// 3. GSE boards serve theory/practical items alongside MCQs: the report review
//    items carry type + markingGuide, the review screen renders the examiner's
//    guide for non-MCQ items, and the sampler still draws MCQs only for the
//    objective paper.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("CBT review links every question to the tutor with its id", () => {
  const review = q("src/components/cbt/ReviewClient.tsx");
  assert.match(review, /\/tutor\?question=\$\{encodeURIComponent\(item\.questionId\)\}&domain=highschool/, "each review item carries an Explain-with-Atria link");
  assert.match(review, /min-h-\[44px\]/, "the Atria link keeps the 44px tap target");
});

test("the tutor page reads the question param after mount (never the banned hook)", () => {
  const page = q("src/app/tutor/page.tsx");
  assert.doesNotMatch(page, /useSearchParams/, "useSearchParams stays banned in prerendered client components");
  assert.match(page, /useQueryParam\("question"\)/, "question id comes from useQueryParam");
  assert.match(page, /params\.set\("questionId", questionId\)/, "the GET carries the question to the API");
  assert.match(page, /questionId: questionId \?\? undefined/, "the POST carries it so the model gets the context");
});

test("the tutor API degrades honestly when no AI provider is configured", () => {
  const route = q("src/app/api/tutor/route.ts");
  assert.match(route, /if \(!apiKey\) return NextResponse\.json\(\{ error: "Tutor is not configured yet[^"]*", notConfigured: true, providerUnavailable: false \}, \{ status: 503 \}\)/, "missing key is a 503 with notConfigured, never a thrown 500");
  assert.match(route, /loadQuestionContext/, "GET/POST load the question under review");
  assert.match(route, /questionContextText/, "the model receives the question, options, key, and marking guide as context");
  assert.match(route, /marking guide \(use it point-by-point for theory\/practical items\)/, "theory/practical items are marked against the examiner's guide");
});

test("the tutor page shows an honest panel when the provider is not connected", () => {
  const page = q("src/app/tutor/page.tsx");
  assert.match(page, /notConfigured/, "the page tracks the 503 notConfigured flag");
  assert.match(page, /connected yet/, "the user is told plainly, not shown a bare error");
  assert.match(page, /OPENAI_API_KEY, OPENAI_BASE_URL,\s*OPENAI_TUTOR_MODEL/, "the panel names the env knobs the owner can set later");
  assert.match(page, /Authored worked explanation/, "the authored explanation still renders when AI is off");
});

test("GSE theory/practical items flow through grading into the review screen", () => {
  const scoring = q("src/lib/cbt/scoring.ts");
  assert.match(scoring, /type\?: string; markingGuide\?: string \| null; explanation\?: string \| null/, "report review items carry type + markingGuide + explanation");
  const submit = q("src/app/api/cbt/submit/route.ts");
  assert.match(submit, /type: true, markingGuide: true, explanation: true/, "the grader selects the item type and marking guide");
  assert.match(submit, /type: row\.type,\s*markingGuide: row\.markingGuide,\s*explanation: row\.explanation,/, "and puts them on the review item");
  const review = q("src/components/cbt/ReviewClient.tsx");
  assert.match(review, /item\.options\.length > 0 \?/, "MCQ items render the option list");
  assert.match(review, /marking guide<\/summary>|Examiner&apos;s marking guide/, "non-MCQ items render the examiner's guide instead of an empty option list");
});

test("the schema and board presets already anticipate theory/practical boards", () => {
  const schema = q("prisma/schema.prisma");
  assert.match(schema, /type\s+String\s+@default\("mcq"\)/, "Question.type defaults to mcq");
  assert.match(schema, /markingGuide\s+String\?/, "markingGuide exists for examiner schemes");
  assert.match(schema, /markingPoints\s+Json\?/, "markingPoints exists for point-by-point schemes");
  const config = q("src/lib/cbt/config.ts");
  assert.match(config, /theoryCapable: boolean/, "every board preset declares whether it serves theory papers");
  const data = q("src/lib/cbt/data.ts");
  assert.match(data, /type: "mcq"/, "the objective sampler draws MCQs only — theory items never leak into the radio paper");
});
