// Contract test: the lane toggle exists in the menu and Settings — and NOTHING
// else may point a user at it (owner directive, 2026-12-01).
//
// "The only direction should be in menu and Settings; there should be a toggle
// or any place that leads to the toggle" — so this repo-wide scan fails if any
// surface outside the menu and Settings links to the lane settings anchor, or
// carries copy that directs the user to switch lanes elsewhere.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");

function sourceFiles(rel) {
  const dir = join(ROOT, rel);
  if (!readdirSync(dir, { withFileTypes: true }).some((e) => e.isDirectory())) return [];
  const out = [];
  const walk = (d) => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(d, entry.name));
      else if (/\.tsx?$/.test(entry.name)) out.push(join(d, entry.name));
    }
  };
  walk(dir);
  return out;
}

/** The two surfaces that may name the toggle. */
const ALLOWED = [/components\/chrome\//, /app\/settings\//];

test("no surface outside the menu and Settings leads the user to the lane toggle", () => {
  const offenders = [];
  for (const file of sourceFiles("src")) {
    const rel = file.slice(ROOT.length + 1).replace(/\\/g, "/");
    if (ALLOWED.some((re) => re.test(rel))) continue;
    const src = readFileSync(file, "utf8");
    if (/learning-domain-settings/.test(src)) offenders.push(`${rel} links to the lane settings anchor`);
    if (/Switch (school type|lanes?)|switch (school type|lane) in settings|Switch between High School and University/i.test(src)) {
      offenders.push(`${rel} carries lane-switch wayfinding copy`);
    }
  }
  assert.deepEqual(offenders, [], `lane toggles referenced outside menu + Settings: ${offenders.join("; ")}`);
});

test("only the menu and Settings can actually CHANGE the lane", () => {
  const changers = [];
  for (const file of sourceFiles("src")) {
    const rel = file.slice(ROOT.length + 1).replace(/\\/g, "/");
    const src = readFileSync(file, "utf8");
    if (/setLearningDomain\s*\(/.test(src) && !/context\/DomainContext/.test(rel)) changers.push(rel);
  }
  assert.deepEqual(
    changers,
    ["src/components/chrome/LaneDropdown.tsx", "src/components/settings/LearningDomainControls.tsx"],
    `unexpected lane changers: ${changers.join(", ")}`
  );
});