// Contract tests for the IP limiter's budget (owner: "too many requests").
//
// An App Router page costs its document + RSC payload + prefetches + icons,
// and campuses share one NAT IP. Counting those blocked whole schools, so
// only real navigations/API calls consume the budget and the ceiling reflects
// that. The limiter still fails open, exactly as before.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

const MW = "src/middleware.ts";

test("assets do not consume the IP budget", () => {
  const src = q(MW);
  assert.ok(src.includes("const ASSET_EXTENSIONS ="), "the asset list exists");
  assert.ok(/svg\|png\|jpe\?g\|webp/.test(src), "icons, images are excluded");
  assert.ok(/webmanifest\|js\|css\|woff2/.test(src), "manifest, chunks and fonts too");
  assert.ok(src.includes("const isAsset = ASSET_EXTENSIONS.test(request.nextUrl.pathname)"), "the allowlist is excluded as well");
  assert.ok(src.includes("if (url && token && !isAsset) {"), "and the counter only runs for real traffic");
});

test("the ceiling reflects real navigation traffic, not a shared NAT of zero", () => {
  const src = q(MW);
  assert.match(src, /const IP_LIMIT_PER_MINUTE = 600;/, "navigations + RSC + prefetches per minute, per IP");
  assert.match(src, /if \(count > IP_LIMIT_PER_MINUTE\)/, "the check reads the constant");
  // The old 100/min ceiling is gone — its comment lives in history, not code.
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(code, /count > 100\b/, "the old false-positive ceiling is gone");
});

test("the limiter still fails open (an outage must not take the site down)", () => {
  const src = q(MW);
  assert.match(src, /Redis unreachable\/misconfigured — fail open/, "a thrown error allows the request");
  assert.match(src, /fall through and allow/, "and so does a non-ok response");
});