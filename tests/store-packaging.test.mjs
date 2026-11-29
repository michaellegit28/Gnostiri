// Contract tests for store packaging (Play TWA verification).
//
// Digital Asset Links is deployment config, never code: the route reads the
// environment, unset deployments 404 honestly (no placeholder that would
// silently fail Play's verification), and no fingerprint is ever hardcoded.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

const ROUTE = "src/app/.well-known/assetlinks/route.ts";
const ENV_EXAMPLE = ".env.example";
const DOC = "docs/store-packaging.md";

test("the assetlinks route is env-driven with no hardcoded fingerprints", () => {
  const src = q(ROUTE);
  assert.match(src, /TWA_SHA256_CERT_FINGERPRINTS/, "the fingerprints come from the environment");
  assert.match(src, /TWA_PACKAGE_NAME/, "so does the package name");
  // No literal fingerprint-shaped strings (colon-separated hex pairs).
  const fingerprints = src.match(/[0-9A-F]{2}(:[0-9A-F]{2}){5,}/g) ?? [];
  assert.deepEqual(fingerprints, [], "no certificate fingerprint is hardcoded");
});

test("an unconfigured deployment 404s honestly instead of failing verification silently", () => {
  const src = q(ROUTE);
  assert.match(src, /status: 404/, "unset fingerprints 404");
  assert.match(src, /Digital Asset Links are not configured/, "with an explanation, not an empty statement");
});

test("a configured deployment returns the standard verification statement", () => {
  const src = q(ROUTE);
  assert.match(src, /delegate_permission\/common\.handle_all_urls/, "the relation is the handle-all-urls delegate");
  assert.match(src, /namespace: "android_app"/, "the target is an android app");
  assert.match(src, /sha256_cert_fingerprints: fingerprints/, "and the fingerprints are normalised (upper-case, colon-separated)");
  assert.match(src, /cache-control/, "with a cache header so verification checks are cheap");
});

test("the env names are documented and the runbook exists", () => {
  const example = q(ENV_EXAMPLE);
  assert.match(example, /TWA_PACKAGE_NAME/, "the package name is a documented env name");
  assert.match(example, /TWA_SHA256_CERT_FINGERPRINTS/, "and so are the fingerprints");
  const doc = q(DOC);
  for (const section of ["Google Play", "F-Droid", "Apple"]) {
    assert.match(doc, new RegExp(section), `the runbook covers ${section}`);
  }
  assert.match(doc, /F-Droid builds \*\*native Android apps from source\*\*/, "and states the F-Droid reality honestly");
});