// Contract test: every dynamic segment root must declare a loading boundary.
//
// A force-dynamic route re-renders on every hit. Without a loading.tsx the
// browser shows a stalled, blank screen for the whole render — which on the
// DB-backed routes is seconds, not milliseconds. 20 of 25 section roots had
// no boundary at all; this test pins the fix so it cannot regress.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const APP = join(ROOT, "src", "app");

const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const relOf = (abs) => abs.slice(ROOT.length + 1).replace(/\\/g, "/");

/** Every src/app/<segment> that renders at least one page. */
function sectionRoots() {
  return readdirSync(APP, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => join(APP, e.name))
    .filter((dir) => {
      // the segment itself is a route, or it contains one
      return (
        existsSync(join(dir, "page.tsx")) ||
        readdirSync(dir, { withFileTypes: true }).some((e) => e.isDirectory() && existsSync(join(dir, e.name, "page.tsx")))
      );
    });
}

/** A route is dynamic when any page under the segment opts into it. */
function segmentIsDynamic(dir) {
  const walk = (d) => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const page = join(d, entry.name, "page.tsx");
      if (existsSync(page) && /export const dynamic = "force-dynamic"/.test(readFileSync(page, "utf8"))) return true;
      if (walk(join(d, entry.name))) return true;
    }
    return false;
  };
  return existsSync(join(dir, "page.tsx")) &&
    /export const dynamic = "force-dynamic"/.test(readFileSync(join(dir, "page.tsx"), "utf8"))
    ? true
    : walk(dir);
}

test("every dynamic segment root declares a loading boundary", () => {
  const missing = [];
  for (const dir of sectionRoots()) {
    if (!segmentIsDynamic(dir)) continue;
    if (!existsSync(join(dir, "loading.tsx"))) missing.push(relOf(dir));
  }
  assert.deepEqual(missing, [], `dynamic segments with no loading.tsx: ${missing.join(", ")}`);
});

test("every loading boundary announces itself to assistive tech", () => {
  // A pulse with no accessible name is decoration; the convention is
  // role=status + aria-busy + a segment label + sr-only text.
  const shell = read("src/components/ui/SectionLoading.tsx");
  for (const dir of sectionRoots()) {
    const file = join(dir, "loading.tsx");
    if (!existsSync(file)) continue;
    const src = readFileSync(file, "utf8");
    // a segment either carries the accessible markup itself or delegates to
    // the shared shell — resolve to the markup that actually renders
    const markup = /SectionLoading/.test(src) ? shell : src;
    assert.match(markup, /role="status"/, `${relOf(file)} announces a status`);
    assert.match(markup, /aria-busy="true"/, `${relOf(file)} marks itself busy`);
    assert.match(markup, /aria-label=/, `${relOf(file)} names the segment`);
    assert.match(markup, /sr-only|Loading…/, `${relOf(file)} carries screen-reader text`);
    assert.doesNotMatch(src, /fetch\(|prisma\./, `${relOf(file)} never fetches (server component, no data)`);
  }
});

test("the shared shell is the one implementation, not 15 hand-rolled copies", () => {
  const shell = read("src/components/ui/SectionLoading.tsx");
  assert.match(shell, /export default function SectionLoading/, "one shared shell");
  const roots = sectionRoots().filter((d) => existsSync(join(d, "loading.tsx")));
  assert.ok(roots.length >= 10, `the boundary set covers the dynamic surface (${roots.length} segments)`);
  // the segment files delegate — they do not re-implement skeleton markup
  for (const dir of roots) {
    assert.match(readFileSync(join(dir, "loading.tsx"), "utf8"), /SectionLoading/, `${relOf(dir)}/loading.tsx delegates to the shared shell`);
  }
});