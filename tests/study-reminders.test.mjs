// Contract tests for the daily study-reminder cron (the last roadmap item).
//
// A study site owes its students two nudges — a streak about to go cold and
// reviews the scheduler says are due. The endpoint must be gated, idempotent
// per day, and respectful of the user's own quiet hours and email opt-in.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

const ROUTE = "src/app/api/cron/study-reminders/route.ts";
const CRON = "vercel.json";

test("the cron is gated — unconfigured or unauthenticated never runs", () => {
  const src = q(ROUTE);
  assert.match(src, /const secret = process\.env\.CRON_SECRET;/, "the secret comes from the environment");
  assert.match(src, /if \(!secret\) \{[\s\S]{0,80}status: 503/, "unconfigured → refuse to run");
  assert.match(src, /req\.headers\.get\("authorization"\) !== `Bearer \$\{secret\}`/, "the bearer is checked");
  assert.match(src, /\{ error: "Unauthorized" \}, \{ status: 401 \}/, "wrong bearer → 401");
});

test("the schedule is declared in vercel.json", () => {
  const cron = q(CRON);
  assert.match(cron, /"path": "\/api\/cron\/study-reminders"/, "the route is registered");
  assert.match(cron, /"schedule": "0 7 \* \* \*"/, "daily, 07:00 UTC (before the study day starts)");
});

test("it is idempotent per day — a Vercel retry never double-notifies", () => {
  const src = q(ROUTE);
  assert.match(src, /const BUCKET = new Date\(\)\.toISOString\(\)\.slice\(0, 10\);/, "a per-day bucket");
  assert.match(src, /async function alreadySent/, "a per-day dedupe helper");
  assert.match(src, /if \(await alreadySent\(row\.userId, "streak_risk"\)\) continue;/, "streak reminders are guarded");
  assert.match(src, /if \(await alreadySent\(row\.userId, "review_due"\)\) continue;/, "and so are review reminders");
});

test("delivery respects quiet hours, opt-in and mutes", () => {
  const src = q(ROUTE);
  assert.match(src, /prefs\?\.emailOptIn && user\?\.email && !isWithinQuietHours\(prefs\.quietHours, now\)/, "email needs opt-in AND outside quiet hours");
  assert.match(src, /if \(prefs\?\.mutedTypes\?\.includes\(payload\.type\)\) return false;/, "a muted type never notifies");
  assert.match(src, /await createNotification\(/, "in-app always lands (the email is the optional extra)");
});

test("both reminders carry real destinations", () => {
  const src = q(ROUTE);
  assert.match(src, /href: "\/progress"/, "streak-risk lands on Progress");
  assert.match(src, /href: "\/university\/revision"/, "due-review lands on the revision queue");
  assert.match(src, /title: `Your \$\{row\.streak\}-day streak ends today`/, "the streak copy uses the real streak");
});

test("the sweep is bounded and reports honestly", () => {
  const src = q(ROUTE);
  assert.match(src, /take: 500/, "a hard bound so one run can't hammer the DB");
  assert.match(src, /streakReminders, reviewReminders, emails, failures/, "the run reports its own counts");
  assert.match(src, /failures \+= 1;/, "and a failed delivery doesn't abort the sweep");
});