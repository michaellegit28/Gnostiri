// First-run checklist on Today — the learner always knows the next step.
//
// The audit's IA verdict: a new learner lands on Today with nothing chosen,
// nothing scheduled and nothing built, and the app never says so. Competitors
// (Khan, Duolingo) all front-load a short, honest "do this next" path; ours
// had the feature tour and nothing after it.
//
// The checklist reads REAL state (board chosen, exam date, plan built, first
// practice) — it never invents progress — and every incomplete step carries one
// 44px door to the surface that resolves it. When everything is done it renders
// nothing: a command-centre screen carries no noise.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

async function lib() {
  return import("../src/lib/onboarding/checklist.ts");
}

test("a brand-new high-school learner gets three real steps with one door each", async () => {
  const { buildChecklistSteps } = await lib();
  const steps = buildChecklistSteps({ domain: "highschool" });
  assert.equal(steps.length, 3, "three steps, not a wall of options");
  const ids = steps.map((s) => s.id);
  assert.deepEqual(ids, ["board", "plan", "practice"], "board → plan → practice");
  for (const step of steps) {
    assert.equal(step.done, false, "nothing is done yet");
    assert.ok(step.href.startsWith("/"), "every step has a real destination");
    assert.ok(step.cta.length > 0, "every step says what the door does");
    assert.ok(step.detail.length > 0, "every step teaches, it does not just label");
  }
  const doors = steps.map((s) => s.href);
  assert.equal(new Set(doors).size, doors.length, "no destination gets two doors on one screen");
});

test("a university learner gets the programme step instead of the board step", async () => {
  const { buildChecklistSteps } = await lib();
  const steps = buildChecklistSteps({ domain: "university" });
  const ids = steps.map((s) => s.id);
  assert.deepEqual(ids, ["enrolment", "plan", "practice"], "both lanes get a path (owner directive: every feature plans for both tracks)");
  const enrolment = steps[0];
  assert.equal(enrolment.href, "/university", "the programme door is the university surface");
  assert.equal(steps[1].href, "/study-plan", "the plan door is the plan surface");
});

test("each step flips to done only when the learner really did it", async () => {
  const { buildChecklistSteps } = await lib();
  const steps = buildChecklistSteps({
    domain: "highschool",
    preferredExam: "jamb",
    examDate: new Date("2026-04-01T00:00:00Z"),
    hasPlan: true,
    hasPractice: true,
  });
  assert.ok(steps.every((s) => s.done), "real state marks every step done");
  const progress = await lib().then((m) => m.checklistProgress(steps));
  assert.equal(progress.complete, true);
  assert.equal(progress.done, 3);
  assert.equal(progress.total, 3);
});

test("a half-done learner sees exactly the steps left", async () => {
  const { buildChecklistSteps, checklistProgress } = await lib();
  const steps = buildChecklistSteps({ domain: "highschool", preferredExam: "waec" });
  const progress = checklistProgress(steps);
  assert.equal(progress.done, 1);
  assert.equal(progress.total, 3);
  assert.equal(progress.complete, false);
  assert.equal(steps[0].done, true, "the chosen board is recorded");
  assert.equal(steps[1].done, false, "no plan yet");
});

test("the plan step needs BOTH a dated plan — a plan without an exam date is not done", async () => {
  const { buildChecklistSteps } = await lib();
  const dated = buildChecklistSteps({ domain: "highschool", hasPlan: true, examDate: "2026-04-01T00:00:00.000Z" });
  assert.equal(dated[1].done, true, "a dated plan closes the step");
  const undated = buildChecklistSteps({ domain: "highschool", hasPlan: true, examDate: null });
  assert.equal(undated[1].done, false, "an undated plan still needs the date");
  const dateOnly = buildChecklistSteps({ domain: "highschool", hasPlan: false, examDate: "2026-04-01T00:00:00.000Z" });
  assert.equal(dateOnly[1].done, false, "a date without a plan is not a plan");
});

test("the exam date step accepts both a Date and an ISO string", async () => {
  const { buildChecklistSteps } = await lib();
  const iso = buildChecklistSteps({ domain: "highschool", examDate: "2026-04-01T00:00:00.000Z" });
  assert.equal(iso[1].done, false, "an ISO date counts as set, but the plan is still missing");
  const date = buildChecklistSteps({ domain: "highschool", examDate: new Date("2026-04-01T00:00:00Z") });
  assert.equal(date[1].done, false, "a Date counts as set, but the plan is still missing");
  const none = buildChecklistSteps({ domain: "highschool", examDate: null });
  assert.equal(none[1].done, false, "no date is not a date");
});

test("the checklist card is on Today, with 44px doors, and hides itself when done", () => {
  const home = q("src/app/page.tsx");
  assert.match(home, /<FirstRunChecklist /, "Today mounts the checklist");
  const card = q("src/components/dashboard/FirstRunChecklist.tsx");
  assert.match(card, /min-h-\[44px\]/, "every door keeps a 44px tap target");
  assert.match(card, /if \(!steps\.length\) return null;/, "a finished checklist renders nothing");
  assert.match(card, /checklistProgress/, "the card shows real progress");
  assert.doesNotMatch(card, /useSearchParams/, "no banned search hook in a prerendered surface");
});

test("the board the learner actually sits is remembered", () => {
  // The live path: /cbt/session builds the paper server-side (the API route
  // is not what the app calls), so the board has to be remembered THERE.
  const page = q("src/app/cbt/session/page.tsx");
  assert.match(page, /rememberBoard/, "the page that serves the paper remembers the board");
  assert.match(page, /getCurrentUser/, "the board is remembered for the signed-in learner");
  const helper = q("src/lib/cbt/remember-board.ts");
  assert.match(helper, /preferredExam/, "the board is written to the learner's profile");
  assert.match(helper, /prisma\.profile\.upsert/, "through a profile upsert");
  const route = q("src/app/api/cbt/session/route.ts");
  assert.match(route, /rememberBoard/, "the API route remembers it too, for direct callers");
});
