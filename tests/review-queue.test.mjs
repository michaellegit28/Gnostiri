// The review queue — what needs review right now, in both lanes.
//
// The audit's finding: "Today has no SM-2 'due now' queue card". The honest
// shape of that gap, once the code is read:
//   • University — a real SM-2 scheduler already exists (ConceptMastery +
//     nextReviewDue) and /university/revision already lists what is due. Today
//     only showed a COUNT, never the items.
//   • High School — there is no SM-2 data at all (concepts are university
//     courses only). The high-school equivalent must be built from real rows:
//     a topic below 60% is weak, a topic not practised for a week is stale.
//     Both are honest, schema-free signals.
// And the defect that makes both hollow: a CBT sitting never wrote topic
// progress, so the main flow (sit a paper) could never fill the queue.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

async function queue() {
  return import("../src/lib/review/queue.ts");
}
async function cbtProgress() {
  return import("../src/lib/review/cbt-progress.ts");
}

const NOW = new Date("2026-12-05T12:00:00.000Z");
const daysAgo = (n) => new Date(NOW.getTime() - n * 86400000);

// ─── The pure queue ─────────────────────────────────────────────────────────

test("a topic below 60% is due because it is weak", async () => {
  const { buildTopicReviewQueue } = await queue();
  const items = buildTopicReviewQueue(
    [{ topicId: "jamb-math-algebra", topicTitle: "Algebra", accuracy: 0.5, lastStudied: daysAgo(1) }],
    NOW
  );
  assert.equal(items.length, 1);
  assert.deepEqual(items[0].reasons, ["weak"]);
  assert.equal(items[0].daysSinceStudied, 1);
});

test("a strong topic last practised long ago is due because it is stale", async () => {
  const { buildTopicReviewQueue } = await queue();
  const items = buildTopicReviewQueue(
    [{ topicId: "jamb-english-poetry", topicTitle: "Poetry", accuracy: 0.9, lastStudied: daysAgo(10) }],
    NOW
  );
  assert.equal(items.length, 1);
  assert.deepEqual(items[0].reasons, ["stale"]);
  assert.equal(items[0].daysSinceStudied, 10);
});

test("a topic can be both weak and stale — both reasons are kept", async () => {
  const { buildTopicReviewQueue } = await queue();
  const items = buildTopicReviewQueue(
    [{ topicId: "jamb-math-algebra", topicTitle: "Algebra", accuracy: 0.4, lastStudied: daysAgo(9) }],
    NOW
  );
  assert.deepEqual(items[0].reasons, ["weak", "stale"]);
});

test("a fresh strong topic is not in the queue — no noise", async () => {
  const { buildTopicReviewQueue } = await queue();
  const items = buildTopicReviewQueue(
    [{ topicId: "jamb-english-poetry", topicTitle: "Poetry", accuracy: 0.95, lastStudied: daysAgo(2) }],
    NOW
  );
  assert.equal(items.length, 0);
});

test("the queue puts what needs attention most first", async () => {
  const { buildTopicReviewQueue } = await queue();
  const items = buildTopicReviewQueue(
    [
      { topicId: "t-stale", topicTitle: "Stale", accuracy: 0.9, lastStudied: daysAgo(12) },
      { topicId: "t-weak", topicTitle: "Weak", accuracy: 0.5, lastStudied: daysAgo(1) },
      { topicId: "t-both", topicTitle: "Both", accuracy: 0.3, lastStudied: daysAgo(20) },
    ],
    NOW
  );
  assert.deepEqual(items.map((i) => i.topicId), ["t-both", "t-weak", "t-stale"]);
});

test("the queue is capped so Today stays a command centre", async () => {
  const { buildTopicReviewQueue } = await queue();
  const rows = Array.from({ length: 12 }, (_, i) => ({
    topicId: `t-${i}`,
    topicTitle: `Topic ${i}`,
    accuracy: 0.5,
    lastStudied: daysAgo(i + 1),
  }));
  assert.equal(buildTopicReviewQueue(rows, NOW, { limit: 5 }).length, 5);
  assert.equal(buildTopicReviewQueue(rows, NOW).length, 12);
});

test("the stale window is a named constant, not a magic number in the UI", async () => {
  const { REVIEW_STALE_DAYS } = await queue();
  assert.equal(REVIEW_STALE_DAYS, 7);
});

test("dates arrive as Date or ISO string — both are read the same", async () => {
  const { buildTopicReviewQueue } = await queue();
  const iso = buildTopicReviewQueue(
    [{ topicId: "t-iso", topicTitle: "ISO", accuracy: 0.9, lastStudied: daysAgo(10).toISOString() }],
    NOW
  );
  assert.equal(iso[0].daysSinceStudied, 10);
});

test("the reason copy is plain and honest", async () => {
  const { reviewReasonLabel } = await queue();
  assert.equal(
    reviewReasonLabel({ reasons: ["weak"], daysSinceStudied: 1, accuracy: 0.5 }),
    "below 60%"
  );
  assert.equal(
    reviewReasonLabel({ reasons: ["stale"], daysSinceStudied: 10, accuracy: 0.9 }),
    "10 days since practice"
  );
  assert.equal(
    reviewReasonLabel({ reasons: ["weak", "stale"], daysSinceStudied: 10, accuracy: 0.4 }),
    "below 60% · 10 days since practice"
  );
});

// ─── A sitting must feed the queue ──────────────────────────────────────────

test("a sitting is summarised per topic, not per paper", async () => {
  const { summarizeTopicAccuracy } = await cbtProgress();
  const rows = summarizeTopicAccuracy([
    { topicId: "jamb-math-algebra", correct: true },
    { topicId: "jamb-math-algebra", correct: false },
    { topicId: "jamb-math-geometry", correct: true },
    { topicId: "jamb-english-poetry", correct: false },
  ]);
  const byId = Object.fromEntries(rows.map((r) => [r.topicId, r]));
  assert.equal(rows.length, 3);
  assert.equal(byId["jamb-math-algebra"].correct, 1);
  assert.equal(byId["jamb-math-algebra"].total, 2);
  assert.equal(byId["jamb-math-algebra"].accuracy, 0.5);
  assert.equal(byId["jamb-english-poetry"].accuracy, 0);
});

test("the CBT submit route records topic progress so a sitting fills the queue", () => {
  const route = q("src/app/api/cbt/submit/route.ts");
  assert.match(route, /recordCbtTopicProgress/, "the route records what the learner proved");
  const helper = q("src/lib/review/record-cbt-progress.ts");
  assert.match(helper, /prisma\.progress\.findFirst/, "the existing row is found");
  assert.match(helper, /prisma\.progress\.update/, "and updated, never duplicated");
  assert.match(helper, /prisma\.progress\.create/, "or created the first time");
  assert.match(helper, /entityType: "topic"/, "at topic level — the granularity the queue reads");
});

// ─── Today, both lanes ──────────────────────────────────────────────────────

test("Today's review queue is a server card with one 44px door", () => {
  const card = q("src/components/dashboard/ReviewQueueToday.tsx");
  assert.doesNotMatch(card, /^["']use client["']/m, "the card is server-rendered");
  assert.match(card, /getTopicReviewQueue/, "it reads real rows");
  assert.match(card, /if \(!items\.length\) return null/, "no noise card when nothing needs review");
  assert.match(card, /href="\/cbt\/drill"/, "one door to the drill");
  assert.match(card, /min-h-\[44px\]/, "the door keeps the 44px tap target");
});

test("Today carries the review queue and no longer the weak-spot strip", () => {
  const page = q("src/app/page.tsx");
  assert.match(page, /<ReviewQueueToday userId=\{user\.id\} \/>/, "Today carries the review queue");
  assert.doesNotMatch(page, /WeakSpotsToday/, "the old weak-spot strip is gone — one card, one door");
  assert.ok(!existsSync(join(ROOT, "src/components/dashboard/WeakSpotsToday.tsx")), "its file is removed");
});

test("the drill drills exactly what the queue promises", () => {
  const drill = q("src/app/cbt/drill/page.tsx");
  assert.match(drill, /getTopicReviewQueue/, "the drill uses the same review set as the card");
  assert.match(drill, /topics: topicIds\.join\(","\)/, "the sitting is scoped to those topics");
  assert.match(drill, /reviewReasonLabel/, "each topic says why it is in the queue");
});

test("/progress offers the same review set, so the two screens agree", () => {
  const progress = q("src/app/progress/page.tsx");
  assert.match(progress, /<ReviewDrillCard userId=\{user\.id\} \/>/, "progress carries the review drill card");
  const card = q("src/components/progress/ReviewDrillCard.tsx");
  assert.match(card, /getTopicReviewQueue/, "the same review set");
  assert.match(card, /href="\/cbt\/drill"/, "one door to the drill");
  assert.match(card, /min-h-\[44px\]/, "44px tap target");
});

test("the university lane lists what is actually due, and respects the SRS switch", () => {
  const uni = q("src/components/dashboard/UniversityToday.tsx");
  assert.match(uni, /getDueConcepts/, "the real SM-2 queue is read, not a guess");
  assert.match(uni, /srsEnabled/, "the learner's spaced-repetition switch is honoured");
  assert.match(uni, /due now/i, "the items say they are due now");
});
