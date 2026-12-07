// Weak-topic drill — contract tests. The drill must sample STRICTLY within the
// student's weak topics (never silently widen to the whole subject), and the
// door to it (/cbt/drill) must exist on Today and on /progress.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("the question sampler can be narrowed to exact topics", () => {
  const data = q("src/lib/cbt/data.ts");
  assert.match(data, /sampleSubjectQuestions\(\s*code: string,\s*subjectTopicId: string,\s*n: number,\s*onlyTopicIds\?: string\[\]\s*\)/, "sampleSubjectQuestions takes an optional onlyTopicIds filter");
  assert.match(data, /onlyTopicIds\?\.length \? descendants\.filter\(\(d\) => onlyTopicIds\.includes\(d\)\) : descendants/, "the filter intersects with the subject's own descendants — a drill can never pull in another subject's questions");
});

test("buildCbtSession accepts focus topics and keeps only subjects that own them", () => {
  const session = q("src/lib/cbt/session.ts");
  assert.match(session, /topicIds: string\[\] = \[\]/, "buildCbtSession has a topicIds parameter");
  assert.match(session, /focusBySubject/, "focus topics are grouped by their owning subject");
  assert.match(session, /none of the focus topics belong to the selected subjects/, "a drill with no matching subject fails loudly instead of widening");
  assert.match(session, /sampleSubjectQuestions\(preset\.code, topicId, count, focusBySubject\?\.get\(topicId\)\)/, "the sampler receives the focus list for that subject");
});

test("the session page forwards the topics param from the URL", () => {
  const page = q("src/app/cbt/session/page.tsx");
  assert.match(page, /topics\?: string/, "searchParams carries topics");
  assert.match(page, /searchParams\?\.topics/, "topics are read from the URL");
  assert.match(page, /buildCbtSession\(preset\.code, mode, subjects, Number\(searchParams\?\.count\) \|\| undefined, minutes, topics\)/, "topics reach the builder");
});

test("/cbt/drill exists, is per-user (force-dynamic), and starts a topics-scoped sitting", () => {
  const drillPath = "src/app/cbt/drill/page.tsx";
  assert.ok(existsSync(join(ROOT, drillPath)), "/cbt/drill page exists");
  const drill = q(drillPath);
  assert.match(drill, /export const dynamic = "force-dynamic"/, "drill is computed per user, never cached");
  assert.match(drill, /getTopicReviewQueue\(user\.id, "highschool"/, "the drill drills the learner's own review queue");
  assert.match(drill, /redirect\("\/login"\)/, "signed-out users are sent to login");
  assert.match(drill, /topics: topicIds\.join\(","\)/, "the start link carries the exact topic ids");
  assert.match(drill, /\/cbt\/session\?\$\{params\.toString\(\)\}/, "the drill starts a real CBT session");
  assert.match(drill, /Nothing to review yet/, "the empty state teaches instead of dead-ending");
});

test("the review-queue door appears on Today and on /progress, 44px tappable", () => {
  const home = q("src/app/page.tsx");
  assert.match(home, /<ReviewQueueToday userId=\{user\.id\} \/>/, "Today carries the review queue");
  const today = q("src/components/dashboard/ReviewQueueToday.tsx");
  assert.match(today, /href="\/cbt\/drill"/, "Today links to the drill");
  assert.match(today, /min-h-\[44px\]/, "the drill CTA keeps the 44px tap target");
  assert.match(today, /if \(!items\.length\) return null/, "no noise card when nothing needs review");

  const progress = q("src/app/progress/page.tsx");
  assert.match(progress, /<ReviewDrillCard userId=\{user\.id\} \/>/, "progress carries the review card");
  const card = q("src/components/progress/ReviewDrillCard.tsx");
  assert.match(card, /href="\/cbt\/drill"/, "progress links to the drill");
  assert.match(card, /min-h-\[44px\]/, "the progress CTA keeps the 44px tap target");
});
