// The repo's floor is a 44px tap target (docs/site-audit-v1.md claims the floor
// is met everywhere). A live browser audit of production found the claim had
// drifted: breadcrumb links were 20px tall, the Settings switches 28px, the
// library inputs 38px, the login checkbox 20px, and the legal links 17px.
//
// The fix has two shapes, because one shape cannot cover everything:
//   - controls that can afford the height (inputs, buttons, the back link)
//     grow the BOX to 44px;
//   - controls that must stay visually small (a breadcrumb link, a switch
//     track, a link inside a sentence) grow the HIT AREA with a
//     pseudo-element, so the layout does not move.
//
// Both are pinned here.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");

const CSS = read("src/app/globals.css");

test("the shared hit-area utility grows a target to 44px without moving the layout", () => {
  assert.match(CSS, /\.gn-hit-44\s*\{/, "the utility exists");
  assert.match(CSS, /\.gn-hit-44::after\s*\{/, "and it works through a pseudo-element");

  const block = CSS.match(/\.gn-hit-44::after\s*\{([\s\S]*?)\}/)[1];
  assert.match(block, /height:\s*44px/, "the hit area is 44px tall");
  assert.match(block, /min-width:\s*44px/, "and at least 44px wide");
  assert.match(block, /position:\s*absolute/, "it is taken out of the flow");
  assert.match(block, /content:\s*""/, "it is generated, not in the markup");
});

test("the breadcrumb links carry the hit area", () => {
  const breadcrumb = read("src/components/ui/Breadcrumb.tsx");
  const link = breadcrumb.match(/<Link[\s\S]*?<\/Link>/)[0];
  assert.match(link, /gn-hit-44/, "a breadcrumb link is 44px to the finger");
});

test("the Settings switches carry the hit area", () => {
  const controls = read("src/components/settings/AppearanceControls.tsx");
  const button = controls.match(/<button[\s\S]*?role="switch"[\s\S]*?>/)[0];
  assert.match(button, /gn-hit-44/, "a switch track is 44px to the finger");
});

test("the login checkbox and the legal links carry the hit area", () => {
  const login = read("src/app/login/page.tsx");
  assert.match(login, /type="checkbox"[\s\S]{0,400}?gn-hit-44/, "the checkbox is 44px to the finger");
  assert.match(login, /href="\/terms"[\s\S]{0,200}?gn-hit-44/, "the Terms link is 44px to the finger");
  assert.match(login, /href="\/privacy"[\s\S]{0,200}?gn-hit-44/, "the Privacy link is 44px to the finger");
});

test("the library inputs and its search button grow the box itself", () => {
  const library = read("src/app/library/page.tsx");
  const inputs = [...library.matchAll(/<input\b[\s\S]*?\/>/g)].map((m) => m[0]);
  assert.ok(inputs.length >= 2, "the library has two filter inputs");
  for (const input of inputs) {
    assert.match(input, /min-h-\[44px\]/, "a filter input is at least 44px tall");
  }
  const button = library.match(/<button\b[\s\S]*?<\/button>/)[0];
  assert.match(button, /min-h-\[44px\]/, "the search button is at least 44px tall");
});

test("the settings back link grows the box itself", () => {
  const settings = read("src/app/settings/page.tsx");
  assert.match(settings, /href="\/profile"[\s\S]{0,300}?min-h-\[44px\]/, "the back link is at least 44px tall");
});
