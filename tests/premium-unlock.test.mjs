// Contract tests for the pre-payments premium unlock (owner directive):
// "make the available themes premium free for now, or enable my Gmail to
// view and use all premium features" — both, honestly, with switches.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const q = (p) => readFileSync(ROOT + p, "utf8");

const ACCESS = "src/lib/access.ts";
const ENTITLEMENTS = "src/lib/entitlements.ts";
const SETTINGS = "src/app/settings/page.tsx";

test("the premium allowlist is env-driven and case-insensitive", () => {
  const src = q(ACCESS);
  assert.match(src, /PREMIUM_EMAILS/, "the allowlist comes from the environment");
  assert.match(src, /export function isPremiumEmail/, "one matcher, used everywhere");
  assert.match(src, /toLowerCase\(\)/, "addresses compare case-insensitively");
  assert.match(src, /PREMIUM_EMAILS\.length === 0\) return false/, "an unset allowlist matches nobody (no leak)");
});

test("an allowlisted email gets every premium feature, not just themes", () => {
  const src = q(ENTITLEMENTS);
  assert.match(src, /if \(isPremiumEmail\(email\)\)/, "entitlements check the allowlist first");
  assert.match(src, /plan: "prime"/, "the allowlisted plan is prime");
  assert.match(src, /return \{ plan: "prime", addons: \["ai-productivity-pack"\], features: allFeatures\(\) \}/, "with the full feature set + the productivity pack");
  assert.match(src, /if \(isPremiumEmail\(email\)\) return true;/, "and hasPremiumAccess short-circuits for it");
});

test("themes are free for the launch period, with a switch back", () => {
  const src = q(ACCESS);
  assert.match(src, /export const THEMES_ALL_FREE = process\.env\.THEMES_ALL_FREE !== "false";/, "on by default, off via one env value");
  const settings = q(SETTINGS);
  assert.match(settings, /if \(THEMES_ALL_FREE\) premium = true;/, "settings hands the selector the unlock");
  assert.match(settings, /getEntitlements\(\{ id: user\.id, email: user\.email \}\)/, "and the entitlements read carries the email");
});

test("the feature call sites carry the email through", () => {
  // The allowlist only works if the identity the callers hold reaches the check.
  const glob = ["src/app/api/documents/route.ts", "src/lib/competition.ts", "src/app/api/ai/assessments/[id]/generate/route.ts"];
  for (const f of glob) {
    const src = q(f);
    assert.match(src, /email/, `${f} passes an email into the entitlement check`);
  }
  // Nothing calls the old signature with a bare id where an email was available.
  const docs = q("src/app/api/documents/route.ts");
  assert.doesNotMatch(docs, /hasPremiumAccess\(user\.id\)/, "no bare-id call where the user object is in scope");
});

test("the env names are documented", () => {
  const example = q(".env.example");
  assert.match(example, /PREMIUM_EMAILS=/, "the allowlist is a documented name");
  assert.match(example, /THEMES_ALL_FREE=/, "and so is the launch-period switch");
});