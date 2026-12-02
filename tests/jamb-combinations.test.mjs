// Contract tests for the JAMB department grouping and course combinations
// (owner directive, 2026-12-02): the subject picker is grouped by department,
// each course fills the free slots, and every requirement is honest about
// what the platform actually has.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

const {
  BAND_NOTES,
  COMBINATION_DISCLAIMER,
  JAMB_COURSES,
  JAMB_DEPARTMENTS,
  resolveCombination,
  SUBJECT_BAND_ORDER,
  SUBJECT_DEPARTMENT,
  subjectSlugOf,
  titleCaseSlug,
  topicIdOfSlug,
} = await import("../src/lib/cbt/jamb-combinations.ts");

const PICKER = "src/components/cbt/Step2Client.tsx";

test("every course names exactly the three free slots", () => {
  for (const c of JAMB_COURSES) {
    assert.equal(c.picks.length, 3, `${c.name} must fill exactly three slots`);
  }
});

test("course ids and names are unique, and every department exists", () => {
  const ids = JAMB_COURSES.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, "course ids are unique");
  const names = JAMB_COURSES.map((c) => c.name);
  assert.equal(new Set(names).size, names.length, "course names are unique");
  const departments = new Set(JAMB_DEPARTMENTS.map((d) => d.id));
  for (const c of JAMB_COURSES) {
    assert.ok(departments.has(c.department), `${c.name} belongs to a real department`);
  }
});

test("the bands hold every subject exactly once, and English is in none of them", () => {
  const seen = [];
  for (const [id, order] of Object.entries(SUBJECT_BAND_ORDER)) {
    for (const slug of order) {
      assert.equal(SUBJECT_DEPARTMENT[slug], id, `${slug} is declared in the ${id} band`);
      assert.ok(!seen.includes(slug), `${slug} is only in one band`);
      seen.push(slug);
    }
  }
  assert.ok(!seen.includes("english"), "the compulsory subject is never inside a band");
  for (const slug of seen) {
    assert.notEqual(subjectSlugOf(`jamb-${slug}`), "english");
  }
});

test("a course resolves to its own subjects, in its own order", () => {
  const all = Object.keys(SUBJECT_DEPARTMENT).map(topicIdOfSlug);
  const medicine = JAMB_COURSES.find((c) => c.id === "medicine");
  const r = resolveCombination(medicine, all);
  assert.deepEqual(r.ids, ["jamb-biology", "jamb-chemistry", "jamb-physics"]);
  assert.equal(r.missing.length, 0);
  assert.match(r.label, /Biology · Chemistry · Physics/);
});

test("an OR-group takes the first available subject instead of inventing one", () => {
  const available = ["jamb-mathematics", "jamb-economics", "jamb-geography"];
  const r = resolveCombination(JAMB_COURSES.find((c) => c.id === "economics"), available);
  assert.deepEqual(r.ids, ["jamb-mathematics", "jamb-economics", "jamb-geography"]);
  assert.equal(r.missing.length, 0);
});

test("a requirement the platform cannot satisfy is reported, never swapped", () => {
  const available = ["jamb-english", "jamb-literature-in-english", "jamb-government"];
  const r = resolveCombination(JAMB_COURSES.find((c) => c.id === "fine-arts"), available);
  assert.ok(r.missing.includes("fine-art"), "the missing subject is named");
  assert.ok(r.ids.every((id) => available.includes(id)), "nothing the platform lacks is put in the paper");
  assert.equal(r.ids.length, 2, "only the satisfiable slots are filled");
});

test("the label reads like the requirement does", () => {
  const all = Object.keys(SUBJECT_DEPARTMENT).map(topicIdOfSlug);
  const r = resolveCombination(JAMB_COURSES.find((c) => c.id === "law"), all);
  assert.match(r.label, /Literature in English · Government · History \(or Christian/, "an OR-group is explained");
  assert.equal(titleCaseSlug("christian-religious-studies"), "Christian Religious Studies");
});

test("the disclaimer and the band notes are present and honest", () => {
  assert.match(COMBINATION_DISCLAIMER, /university/i, "the brochure is named as the authority");
  assert.ok(BAND_NOTES.science, "the cross-cutting geography note is there");
  assert.ok(BAND_NOTES.commercial, "and the commercial mathematics note is there");
});

test("a practice sitting's length follows the board's own pace", async () => {
  const mod = await import("../src/lib/cbt/config.ts");
  const { naturalPracticeMinutes, presetFor } = mod;
  const jamb = presetFor("jamb");
  assert.equal(naturalPracticeMinutes(jamb, 10), 15, "ten questions: fifteen minutes");
  assert.equal(naturalPracticeMinutes(jamb, 40), 30, "forty questions: half an hour");
  assert.equal(naturalPracticeMinutes(jamb, 60), 45, "sixty questions: forty-five — never a 15-minute clock on a 60-question paper");
  for (const n of jamb.practice.countOptions) {
    assert.ok(jamb.practice.durationOptionsMinutes.includes(naturalPracticeMinutes(jamb, n)), `${n} questions maps to a real duration option`);
  }
});

test("the picker groups by department and fills from a course chip", () => {
  const src = q(PICKER);
  assert.match(src, /JAMB_DEPARTMENTS/, "the department bands come from one source");
  assert.match(src, /aria-label="Department"/, "and are a labelled radiogroup");
  assert.match(src, /JAMB_COURSES\.filter/, "the course chips are filtered by the chosen band");
  assert.match(src, /applyCourse/, "and a chip fills the slots");
  assert.match(src, /COMBINATION_DISCLAIMER/, "with the disclaimer rendered");
  assert.match(src, /SUBJECT_BAND_ORDER/, "the grid lists the band's subjects, in form order");
  assert.match(src, /setCourseId\(null\)/, "a manual click clears the course chip — the candidate's choice wins");
  assert.doesNotMatch(src, /subjects\s*\n?\s*\.filter\(\(s\) => !lockedSubject/, "the old unfiltered grid is gone");
  assert.match(src, /naturalPracticeMinutes/, "and the length follows the board's pace");
});