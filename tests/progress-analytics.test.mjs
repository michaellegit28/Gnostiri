// Contract tests for /progress as the analytics home (IA rework).
//
// Home answers "what now"; everything merely interesting lives here — stat
// chips, the week timeline, the ranking and achievements. The page is a
// server shell (auth + DB reads server-side) over a client dashboard for the
// lane-filtered tables (AGENTS.md rule 4).

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

const PAGE = "src/app/progress/page.tsx";
const CLIENT = "src/components/progress/ProgressDashboard.tsx";
const RINGS = "src/components/progress/StatRings.tsx";
const HOME = "src/app/page.tsx";

test("Progress is a server component that gates auth server-side", () => {
  const page = q(PAGE);
  assert.doesNotMatch(page, /^["']use client["']/m, "the analytics shell is server-rendered");
  assert.match(page, /getCurrentUser\(\)/, "auth is resolved server-side");
  assert.match(page, /from ["']@\/lib\/db["']/, "DB reads live server-side (rule 4)");
  assert.match(page, /Sign in required/, "an anonymous visitor gets the sign-in card");
});

test("Progress carries the analytics surfaces, with gamification demoted to the bottom", () => {
  const page = q(PAGE);
  assert.match(page, /<ProgressDashboard domain={domain} \/>/, "the analytics dashboard gets the server-resolved lane");
  assert.match(page, /<LeagueStatusWidget \/>/, "the global ranking");
  assert.match(page, /<RecentAchievements /, "recent achievements");
  assert.ok(page.indexOf("Ranking & achievements") > page.indexOf("<ProgressDashboard"), "ranking + achievements render BELOW the analytics dashboard");
  const home = q(HOME);
  for (const banned of [/StatsRow/, /LeagueStatusWidget/, /RecentAchievements/]) {
    assert.doesNotMatch(home, banned, "Home carries no analytics");
  }
});

test("the analytics dashboard is the client half, server-scoped to one lane", () => {
  const src = q(CLIENT);
  assert.match(src, /^["']use client["']/m, "the interactive dashboard is a client component");
  assert.match(src, /api\/progress\/dashboard\?domain=\$\{domain\}/, "the server-resolved lane drives the fetch");
  assert.doesNotMatch(src, /@\/lib\/db|from ["']@prisma\/client["']/, "no DB client in the client bundle");
  assert.doesNotMatch(src, /setActiveTab/, "no school-type toggle on Progress — it lives in the menu and Settings");
  assert.doesNotMatch(src, /studyPlan/, "no Today's plan card — that is Home's job");
});

test("the headline stats are animated rings, not rectangular cards", () => {
  const src = q(RINGS);
  assert.match(src, /^["']use client["']/m, "the rings animate on mount");
  assert.match(src, /strokeDasharray/, "each stat is an SVG donut");
  assert.match(src, /strokeDashoffset=\{circumference \* \(1 - progress\)\}/, "the ring fills, not just a number");
  assert.match(src, /aria-label="Your headline stats"/, "the trio is one labelled group");
});

test("the ring numbers stay honest while the ring shows the goal", () => {
  const src = q(RINGS);
  assert.match(src, /Math\.max\(0, Math\.min\(1, goal > 0 \? value \/ goal : 0\)\)/, "the ring caps at its goal");
  assert.match(src, /display: streak > 0 \? `\$\{streak\}` : "—"/, "but the displayed number is the real value");
});