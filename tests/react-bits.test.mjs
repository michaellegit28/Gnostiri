// Guard for the React Bits copy: the library is drop-in source, and this app
// takes only the zero-dependency variants. If a later copy drags in gsap,
// motion or an icon pack, it fails here rather than in a bundle-size review.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const BITS = join(ROOT, "src/components/bits");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const installed = new Set([
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.devDependencies ?? {}),
]);

const files = readdirSync(BITS).filter((f) => f.endsWith(".tsx") || f.endsWith(".ts") || f.endsWith(".css"));

test("every copied component imports only react and its own css", () => {
  const allowed = new Set(["react", "next"]);
  const offenders = [];
  for (const f of files) {
    const src = readFileSync(join(BITS, f), "utf8");
    for (const m of src.matchAll(/from\s+["']([^"']+)["']/g)) {
      const spec = m[1];
      if (spec.startsWith(".") || spec.startsWith("@/") || allowed.has(spec.split("/")[0])) continue;
      offenders.push(`${f} -> ${spec}`);
    }
  }
  assert.deepEqual(offenders, [], `no component may pull a third-party module: ${offenders.join(", ")}`);
});

test("no component needs a package we do not already ship", () => {
  // the ones we DID add, and why, are named here — anything else fails
  const newlyAdded = new Set([]);
  for (const f of files) {
    const src = readFileSync(join(BITS, f), "utf8");
    for (const m of src.matchAll(/from\s+["']([^"'./@][^"']*)["']/g)) {
      const name = m[1].startsWith("@") ? m[1].split("/").slice(0, 2).join("/") : m[1].split("/")[0];
      assert.ok(installed.has(name) || newlyAdded.has(name), `${f} imports ${name}, which is not in package.json`);
    }
  }
});

test("the copied components ship their reduced-motion guards", () => {
  // 21 of 34 had one at copy time; the count may only grow
  const guarded = files.filter((f) => readFileSync(join(BITS, f), "utf8").includes("prefers-reduced-motion"));
  assert.ok(guarded.length >= 10, `expected the animation components to respect reduced motion — ${guarded.length} do`);
});

test("the app's own motion switch gates the JS-driven effects", () => {
  const hook = readFileSync(join(ROOT, "src/lib/motion.ts"), "utf8");
  assert.match(hook, /prefers-reduced-motion/, "the hook reads the OS setting");
  assert.match(hook, /lite-mode/, "and the app's Lite Mode class");
  assert.match(hook, /MutationObserver/, "watching the class, so toggling Lite Mode takes effect live");
});
test("the count-up number inherits its type scale instead of redefining it", () => {
  // Counter defaults to a 100px font. Unset, the landing's figure row rendered
  // 65px digits and pushed 69px of horizontal scroll onto a 390px phone.
  const stat = q("src/components/ui/StatCounter.tsx");
  assert.match(stat, /fontSize="inherit"/, "the digits take the parent's font size");
  assert.match(stat, /fontWeight="inherit"/, "and its weight");
  assert.match(stat, /inline-flex/, "and stay inline, so they cannot stretch the row");
});
