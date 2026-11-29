// Contract tests for the AI-lane assessment items + deterministic scoring.
//
// The University AI Studio's assessments can now hold real items and be
// graded deterministically — no model scores a quiz of known answers, so a
// score is reproducible, cheap and honest. Scoring is server-side only: the
// client sends option picks, never a score.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

const LIB = "src/lib/ai-assessment-items.ts";
const ITEMS_ROUTE = "src/app/api/ai/assessments/[id]/items/route.ts";
const ATTEMPT_ROUTE = "src/app/api/ai/assessments/[id]/attempt/route.ts";

test("items are stored inside the assessment config (no new AI-lane migration)", () => {
  const lib = q(LIB);
  assert.match(lib, /parseItems\(config: unknown\)/, "the stored item set is parsed defensively");
  assert.match(lib, /type: "mcq"/, "items are multiple-choice — deterministically gradeable");
  const route = q(ITEMS_ROUTE);
  assert.match(route, /config: \{ items: next \}/, "items append into the assessment's config");
});

test("option ids are minted server-side — a client cannot forge a key", () => {
  const route = q(ITEMS_ROUTE);
  assert.match(route, /correctIndex/, "the authoring body marks the correct option by index");
  assert.doesNotMatch(route, /correctOptionId/, "no client-supplied option id is ever stored");
  const lib = q(LIB);
  assert.match(lib, /const correct = options\[input\.correctIndex\]/, "the key is resolved from server-minted ids");
});

test("the items route validates hard (prompt, 2–5 options, an index, ownership)", () => {
  const route = q(ITEMS_ROUTE);
  assert.match(route, /A question is required/, "a prompt is mandatory");
  assert.match(route, /Add \$\{MIN_OPTIONS\}–\$\{MAX_OPTIONS\} options/, "option count is bounded");
  assert.match(route, /Mark which option is correct/, "the correct index is mandatory");
  assert.match(route, /where: \{ id, userId: user\.id \}/, "ownership is enforced in the query");
  assert.match(route, /An assessment holds at most \$\{MAX_ITEMS\} items/, "the item count is bounded");
});

test("scoring is deterministic and server-side — the client never sends a score", () => {
  const lib = q(LIB);
  assert.match(lib, /export function scoreAttempt/, "one scoring function owns the grade");
  assert.match(lib, /score: items\.length > 0 \? correctCount \/ items\.length : 0/, "the score is the exact fraction correct");
  assert.match(lib, /byItem\.get\(item\.id\)/, "the correct key is read from the stored item, not the request");

  const route = q(ATTEMPT_ROUTE);
  assert.doesNotMatch(route, /p\.score|payload\.score|body\.score/, "no client-supplied score is accepted anywhere");
  assert.match(route, /const result = scoreAttempt\(items, responses\)/, "the route grades via the shared function");
  assert.match(route, /score: result\.score/, "and persists the computed score, not the client's");
  assert.match(route, /responses: responses as unknown as object/, "the raw picks are persisted too (auditable history)");
});

test("unanswered items count as incorrect and the feedback carries the key", () => {
  const lib = q(LIB);
  assert.match(lib, /byItem\.get\(item\.id\) \?\? null/, "an unanswered item is a null pick → incorrect");
  assert.match(lib, /correctOptionId: item\.correctOptionId/, "feedback reveals the key only after submission");
  assert.match(lib, /explanation: item\.explanation/, "the explanation lands with the feedback");
});

test("the attempt route degrades gracefully like the rest of the AI lane", () => {
  const route = q(ATTEMPT_ROUTE);
  assert.match(route, /migrations pending/, "a missing migration is an honest 503, not a crash");
  assert.match(route, /This assessment has no items yet/, "an empty assessment refuses an attempt");
  assert.match(route, /Answer at least one item/, "and so does a blank submission");
  assert.match(route, /where: \{ id, userId: user\.id \}/, "ownership enforced");
});

// ─── Generation: the model authors, the key is still stored server-side ──────

const GENERATE_ROUTE = "src/app/api/ai/assessments/[id]/generate/route.ts";

test("generation turns a real source into items and never fabricates one", () => {
  const route = q(GENERATE_ROUTE);
  assert.match(route, /noteId/, "a source is one of the learner's own notes");
  assert.match(route, /pasted/, "or pasted text");
  assert.match(route, /Pick one of your notes, or paste source text/, "and never a bodiless request");
  assert.match(route, /where: \{ id: noteId, userId: user\.id \}/, "notes are ownership-scoped");
  assert.match(route, /pasted\.slice\(0, QUIZ_TEXT_CAP\)/, "pasted text is capped for cost");
});

test("every generated item still passes the house invariants", () => {
  const route = q(GENERATE_ROUTE);
  assert.match(route, /validateQuizItem\(draft\)/, "the same invariant checker the Desk pipeline uses");
  assert.match(route, /No generated item passed the house invariants/, "a fully-invalid batch is refused, not stored");
  assert.match(route, /correctIndex: draft\.options\.indexOf\(draft\.correctAnswer\)/, "the key is resolved verbatim from the options");
});

test("generation is env-gated and degrades honestly", () => {
  const route = q(GENERATE_ROUTE);
  assert.match(route, /isAiConfigured\(\)/, "the generator is env-gated like the rest of the AI lane");
  assert.match(route, /AI generation isn't configured on this deployment yet/, "an unconfigured deploy gets an honest 503");
  assert.match(route, /model returned no items/, "and so does an empty model response");
});

test("generation respects the item cap and stays deterministic afterwards", () => {
  const route = q(GENERATE_ROUTE);
  assert.match(route, /MAX_ITEMS - items\.length/, "the remaining room caps the batch");
  assert.match(route, /buildItem\(\{/, "generated items go through the same server-minted builder");
  const attempt = q(ATTEMPT_ROUTE);
  assert.match(attempt, /scoreAttempt\(items, responses\)/, "grading stays deterministic — the model never grades");
});

test("generation carries a daily cost guard (fail-open when unconfigured)", () => {
  const route = q(GENERATE_ROUTE);
  assert.match(route, /generationAllowance\(premium\)/, "the cap is resolved from the shared limiter");
  assert.match(route, /getDailyCount\(user\.id, "assessment-generate"\)/, "and the day's usage is read before the model call");
  assert.match(route, /status: 429/, "an over-budget user gets a 429, not a model call");
  assert.match(route, /incrementDaily\(user\.id, "assessment-generate"\)/, "successful generations are counted");

  const usage = q("src/lib/ai-usage.ts");
  assert.match(usage, /UPSTASH_REDIS_REST_URL/, "the limiter uses the same store as the tutor");
  assert.match(usage, /if \(!url \|\| !token\) return 0;/, "and fails open when unconfigured — never breaks the feature");
  assert.match(usage, /EXPIRE/, "counters expire so yesterday's budget is gone");
});