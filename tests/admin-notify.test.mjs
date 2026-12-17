// Admin notifications are fan-out through the one notification writer.
//
// A queued report, contribution or transfer currently waits for someone to
// open a page. Admin fan-out must reuse createNotification so muted types and
// quiet hours still apply, must resolve ADMIN_EMAILS through the shared
// parser, and must not let a feature call the email provider itself.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("the allowlist parser is shared and tolerant of spacing/case/quotes", async () => {
  const { parseEmailAllowlist } = await import("../src/lib/email-allowlist.ts");
  assert.deepEqual(parseEmailAllowlist(" A@x.test , b@x.test "), ["a@x.test", "b@x.test"]);
  assert.deepEqual(parseEmailAllowlist('"a@x.test","b@x.test"'), ["a@x.test", "b@x.test"]);
  assert.deepEqual(parseEmailAllowlist(""), []);
  assert.deepEqual(parseEmailAllowlist(undefined), []);
});

test("admin auth uses the shared parser", () => {
  const src = q("src/lib/admin-auth.ts");
  assert.match(src, /parseEmailAllowlist\(/, "ADMIN_EMAILS must be parsed in one place");
  assert.doesNotMatch(src, /\.split\(","\)\.map/, "the inline parser is no longer duplicated");
});

test("notify exposes an admin fan-out", () => {
  const src = q("src/lib/notify.ts");
  assert.match(src, /export async function notifyAdmins\(/, "there is one admin fan-out entry point");
  assert.match(src, /parseEmailAllowlist\(process\.env\.ADMIN_EMAILS\)/, "it resolves the admin allowlist");
  assert.match(src, /createNotification\(/, "it writes through the single notification writer");
});

test("admin fan-out fails closed when ADMIN_EMAILS is unset", () => {
  const src = q("src/lib/notify.ts").split("export async function notifyAdmins")[1] ?? "";
  assert.match(src, /if \(admins\.length === 0\) return \[\]/, "no allowlist means no admin rows, not a throw");
});

test("admin fan-out does not call the email provider directly", () => {
  const source = q("src/lib/notify.ts").split("export async function notifyAdmins")[1] ?? "";
  const adminFanOut = source.split("export async function notifyEmail")[0] ?? "";
  assert.doesNotMatch(adminFanOut, /notifyEmail\(/, "delivery policy stays inside createNotification");
});

test("the review notification type is declared", () => {
  const src = q("src/lib/notify.ts");
  assert.match(src, /"content_review"/, "queued governance work has a first-class type");
});

test("queue routes notify admins through the fan-out", () => {
  const reports = q("src/app/api/content-reports/route.ts");
  assert.match(reports, /notifyAdmins\(/, "a new report alerts the admin queue");

  const contributions = q("src/app/api/question-sets/route.ts");
  assert.match(contributions, /notifyAdmins\(/, "a submitted question set alerts the admin queue");

  const transfer = q("src/app/api/university/transfer/route.ts");
  assert.match(transfer, /notifyAdmins\(/, "a transfer request alerts the admin queue");
});