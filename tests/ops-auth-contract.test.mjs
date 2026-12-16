// Ops secrets are bearer credentials, not URL parameters.
//
// A query-string secret lands in Vercel request logs, browser history and
// Referer headers; that is how a high-value owner tool stops being private.
// These tests pin the seam that reads the secret and forbid the query form
// across the API surface.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

function apiFiles(dir = "src/app/api") {
  const abs = join(ROOT, dir);
  return readdirSync(abs, { withFileTypes: true }).flatMap((entry) => {
    const rel = join(dir, entry.name);
    if (entry.isDirectory()) return apiFiles(rel);
    return entry.isFile() && entry.name === "route.ts" ? [rel] : [];
  });
}

test("the ops helper accepts the secret only from a header", async () => {
  process.env.REVALIDATE_SECRET = "unit-test-secret";
  const { hasOpsSecret } = await import("../src/lib/ops-secret.ts");

  const bearer = { headers: new Headers({ authorization: "Bearer unit-test-secret" }) };
  const legacyHeader = { headers: new Headers({ "x-revalidate-secret": "unit-test-secret" }) };
  const wrong = { headers: new Headers({ authorization: "Bearer nope" }) };
  const missing = { headers: new Headers() };
  const url = {
    headers: new Headers(),
    nextUrl: new URL("https://example.com/?secret=unit-test-secret"),
  };

  assert.equal(hasOpsSecret(bearer), true, "Authorization: Bearer is accepted");
  assert.equal(hasOpsSecret(legacyHeader), true, "the existing header name is accepted");
  assert.equal(hasOpsSecret(wrong), false);
  assert.equal(hasOpsSecret(missing), false);
  assert.equal(hasOpsSecret(url), false, "a query-string secret is not a credential");
});

test("the helper fails closed when the environment secret is unset", async () => {
  delete process.env.REVALIDATE_SECRET;
  const { hasOpsSecret } = await import("../src/lib/ops-secret.ts");
  assert.equal(
    hasOpsSecret({ headers: new Headers({ authorization: "Bearer anything" }) }),
    false,
    "no configured secret means no ops access",
  );
});

test("no API route reads a secret from the query string", () => {
  const offenders = [];
  for (const file of apiFiles()) {
    const src = q(file);
    if (/searchParams\.get\(["']secret["']\)/.test(src)) offenders.push(file);
  }
  assert.deepEqual(offenders, [], `query-string secret still read by: ${offenders.join(", ")}`);
});

test("every secret comparison uses a timing-safe comparison", () => {
  const files = [
    "src/lib/ops-auth.ts",
    "src/app/api/admin/launch-tokens/generate/route.ts",
    "src/app/api/ranking/season/close/route.ts",
    "src/app/api/revalidate/route.ts",
  ];
  for (const file of files) {
    const src = q(file);
    assert.doesNotMatch(
      src,
      /secret\s*===\s*process\.env\.REVALIDATE_SECRET|process\.env\.REVALIDATE_SECRET\s*===\s*secret/,
      `${file} compares the secret with === — use the timing-safe ops helper`,
    );
  }
});

test("the high-value ops routes accept an admin session OR the header secret", () => {
  for (const file of [
    "src/app/api/admin/launch-tokens/generate/route.ts",
    "src/app/api/ranking/season/close/route.ts",
  ]) {
    const src = q(file);
    assert.match(src, /requireAdmin|hasAdminOrOpsSecret/, `${file} must consult the admin allowlist`);
  }
});