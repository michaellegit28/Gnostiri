// Tutor provider honesty + feature-tour dismissal — regression tests.
//
// Live production finding (2026-12-05): the tutor's configured provider
// (Nvidia NIM gateway) answers 410 Gone (`nvcf-error-source:
// gateway_rejected`) for every request. The route caught it and answered a
// bare {"error":"Tutor unavailable"} 503 — no `notConfigured`, so the tutor
// page showed a red error instead of the honest "the AI tutor isn't connected
// yet" panel the learner deserves. A provider failure must never surface as a
// 500, and must always surface as the honest, actionable state.
//
// Second live finding: the first-sign-in feature tour closed on Escape without
// marking itself seen, so it popped up again on the very next navigation.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

async function classifier() {
  const mod = await import("../src/lib/tutor/provider-status.ts");
  return mod.classifyProviderFailure;
}

test("a retired model endpoint (410) degrades to the honest not-connected state", async () => {
  const classify = await classifier();
  const result = classify({ status: 410, message: "410 status code (no body)" });
  assert.equal(result.status, 503, "a provider failure is never our bug — never a 500");
  assert.equal(result.notConfigured, true, "the learner is told the tutor has no working provider");
  assert.equal(result.providerUnavailable, true, "the nuance: a provider is set but not answering");
  assert.match(result.error, /provider/i, "the message speaks plainly about the provider");
  assert.doesNotMatch(result.error, /api[_-]?key\s*[:=]/i, "no credential material leaks into the message");
});

test("rejected credentials (401/403) and a missing model (404) are honest too", async () => {
  const classify = await classifier();
  for (const status of [401, 403, 404]) {
    const result = classify({ status });
    assert.equal(result.status, 503, `status ${status} must not become a 500`);
    assert.equal(result.notConfigured, true, `status ${status} means no working provider`);
    assert.equal(result.providerUnavailable, true);
  }
});

test("a busy or sick provider is flagged, but never mislabelled as unconfigured", async () => {
  const classify = await classifier();
  const busy = classify({ status: 429 });
  assert.equal(busy.notConfigured, false, "a rate limit is not a configuration problem");
  assert.equal(busy.providerUnavailable, true);
  assert.match(busy.error, /busy|try again/i, "the learner is told to retry, not to blame their setup");

  const sick = classify({ status: 503 });
  assert.equal(sick.notConfigured, false);
  assert.equal(sick.providerUnavailable, true);
});

test("an unknown failure still degrades honestly instead of throwing a 500", async () => {
  const classify = await classifier();
  const result = classify(new Error("socket hang up"));
  assert.equal(result.status, 503);
  assert.equal(result.providerUnavailable, true);
  assert.ok(result.error.length > 0, "there is always something to show the learner");

  const empty = classify(undefined);
  assert.equal(empty.status, 503);
  assert.equal(empty.providerUnavailable, true);
});

test("the route answers provider failures with the honest body, never a bare error", () => {
  const route = q("src/app/api/tutor/route.ts");
  assert.match(route, /classifyProviderFailure/, "the route classifies provider failures with the shared helper");
  assert.match(route, /notConfigured/, "the honest body carries notConfigured");
  assert.match(route, /providerUnavailable/, "and providerUnavailable");
  assert.match(route, /catch \(error\)[\s\S]*?classifyProviderFailure\(error\)/, "the catch classifies the failure");
  assert.doesNotMatch(route, /\{ error: "Tutor unavailable" \}/, "the old bare 503 body is gone");
  assert.doesNotMatch(route, /status: 500/, "no provider path answers 500");
});

test("a stream that dies mid-answer reports the same honest state", () => {
  const route = q("src/app/api/tutor/route.ts");
  assert.match(route, /data: \$\{JSON\.stringify\(\{ error: [^}]+\}\)\}/, "a failed stream emits an error frame, not a silent truncation");
});

test("the tutor page shows the honest panel for a provider that isn't answering", () => {
  const page = q("src/app/tutor/page.tsx");
  assert.match(page, /providerUnavailable/, "the page tracks the providerUnavailable flag");
  assert.match(page, /notConfigured \|\| providerUnavailable/, "the honest panel covers both 'never configured' and 'configured but not answering'");
  assert.match(page, /OPENAI_API_KEY, OPENAI_BASE_URL,\s*OPENAI_TUTOR_MODEL/, "the panel still names the env knobs any provider can use");
});

test("the feature tour's Escape dismissal persists, so it cannot reappear next navigation", () => {
  const tour = q("src/components/onboarding/FeatureTour.tsx");
  const escapeHandler = tour.match(/function onKey[\s\S]*?\n {4}\}/);
  assert.ok(escapeHandler, "the tour has an Escape handler");
  assert.match(escapeHandler[0], /dismiss\(\)/, "Escape dismisses (persists 'seen') instead of only closing");
  assert.doesNotMatch(escapeHandler[0], /setOpen\(false\)/, "Escape must not only hide the dialog");
});
