// Failed admin access must leave a record.
//
// Approved admin writes were audited with the actor's email, but a rejected
// attempt — a signed-in non-admin hitting an admin surface, or an unconfigured
// allowlist — was logged nowhere. That is the gap that makes probing admin
// routes invisible. The audit write is best-effort: it must never break the
// access decision itself.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("there is an append-only admin access audit table", () => {
  const schema = q("prisma/schema.prisma");
  assert.match(schema, /model AdminAccessAudit \{/, "denials need their own audit record");
  assert.match(schema, /authorized\s+Boolean/, "the decision itself is stored");
  assert.match(schema, /reason\s+String/, "the denial reason is stored");
  assert.match(schema, /createdAt\s+DateTime\s+@default\(now\(\)\)/, "attempts are timestamped");
});

test("the audit migration is additive", () => {
  const migration = q("prisma/migrations/20261217120000_admin_access_audit/migration.sql");
  assert.match(migration, /CREATE TABLE IF NOT EXISTS "AdminAccessAudit"/, "additive table creation");
  assert.doesNotMatch(migration, /\bDROP\s+TABLE\b/i, "no destructive drops");
  assert.doesNotMatch(migration, /\bDELETE\s+FROM\b/i, "no data deletion");
});

test("requireAdmin records a denial without weakening the gate", () => {
  const src = q("src/lib/admin-auth.ts").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.match(src, /recordAdminDenial\(/, "a denial is recorded");
  assert.match(
    src,
    /if \(allowlist\.length === 0\)[\s\S]*?recordAdminDenial\(/,
    "an unconfigured allowlist is audited before the refusal is returned",
  );
  assert.match(
    src,
    /!user\.email \|\| !allowlist\.includes\([\s\S]*?recordAdminDenial\(/,
    "a signed-in non-admin is audited before the refusal is returned",
  );
  assert.match(src, /if \(allowlist\.length === 0\)[\s\S]*?reason: "Admin access is not configured"/, "an unconfigured allowlist still fails closed");
});

test("the audit helper is best-effort and never throws into the access decision", () => {
  const src = q("src/lib/admin-access-audit.ts").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.match(src, /try \{/, "the write is wrapped");
  assert.match(src, /catch\s*(\(error\))?\s*\{/, "and swallowed");
  assert.match(src, /console\.error\(/, "a failure is observable");
});

test("authorized access is not written to the denial audit table", () => {
  const src = q("src/lib/admin-access-audit.ts");
  assert.doesNotMatch(
    src,
    /authorized:\s*true/,
    "this helper is for denials; approved actions keep their own audit rows",
  );
});