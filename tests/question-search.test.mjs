// Contract tests for the question search (the audit's one missing study
// feature): lane-scoped, capped, honest, with server-computed destinations.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

const API = "src/app/api/questions/search/route.ts";
const UI = "src/components/study/QuestionSearch.tsx";
const PAGE = "src/app/study/page.tsx";

test("the search is lane-scoped — the session decides, not the query string", () => {
  const src = q(API);
  assert.match(src, /const activeDomain = user \? await resolveLearningDomain\(user\.id\) : "highschool"/, "the lane comes from the session");
  assert.match(src, /if \(domain !== activeDomain\)[\s\S]*?404/, "a cross-lane request is refused");
  assert.match(src, /where: \{[\s\S]{0,80}domain,/, "the query is scoped by that lane");
});

test("results are capped and the cap is reported", () => {
  const src = q(API);
  assert.match(src, /take: MAX_RESULTS/, "a hard cap");
  assert.match(src, /capped: rows\.length === MAX_RESULTS/, "and the caller is told when it hit");
  const ui = q(UI);
  assert.match(ui, /showing the first 20/, "the UI says it capped, and how to refine");
});

test("destinations are computed server-side (no client slug guessing)", () => {
  const api = q(API);
  assert.match(api, /const subjectSlug = subjectTopic && boardCode \? subjectTopic\.id\.replace\(`\$\{boardCode\}-`, ""\) : null;/, "the subject slug is derived from the tree id");
  assert.match(api, /const topicSlug = subjectTopic \? row\.topic\.id\.replace\(`\$\{subjectTopic\.id\}-`, ""\) : null;/, "and the topic slug likewise");
  const ui = q(UI);
  assert.doesNotMatch(ui, /\.replace\(\/\\s\+\/g, "-"\)/, "no client-side title-to-slug guessing");
  assert.match(ui, /href=\{hit\.href\}/, "the UI links exactly what the server computed");
});

test("the search is debounced and honest about its states", () => {
  const src = q(UI);
  assert.match(src, /setTimeout\(/, "the search is debounced");
  assert.match(src, /\}, 300\)/, "at 300ms");
  assert.match(src, /Type at least \$\{MIN_QUERY\} characters|needle\.length < 2/, "short queries ask for more");
  assert.match(src, /No \{domainLabel\(domain\)\} question mentions that yet/, "the empty state is honest and encouraging");
  assert.match(src, /role="status"/, "the busy state is announced");
  assert.ok(src.includes('aria-label={`Search ${domainLabel(domain)} questions`}'), "and the input is named");
});

test("the search heads the Study hub", () => {
  const page = q(PAGE);
  assert.match(page, /<QuestionSearch domain=\{domain\} \/>/, "the hub mounts it");
  assert.ok(page.indexOf("<QuestionSearch") < page.indexOf("<StudyGrid"), "above the grid");
});