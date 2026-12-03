// Contract tests for the billing record: the schema, the charge-recording path,
// and the page that finally shows a subscriber what they paid.
//
// The gap these close: PaymentEvent is a webhook idempotency ledger and
// Subscription is one mutable row, so a charge simply overwrote the last one and
// there was NO history at all. A billing page over that data would have had to
// invent everything it showed.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));

test("the billing record exists as its own table, not a comment on PaymentEvent", () => {
  const schema = q("prisma/schema.prisma");
  assert.match(schema, /model Payment \{/, "one row per charge");
  assert.match(schema, /model Invoice \{/, "one row per invoice document");
  // The things a history UI cannot be built without.
  assert.match(schema, /amountCents\s+Int/, "the amount is stored");
  assert.match(schema, /currency\s+String/, "and the currency");
  assert.match(schema, /userId\s+String/, "and whose it was");
  assert.match(schema, /providerRef\s+String\s+@unique/, "keyed per charge, so it cannot be double-recorded");
});

test("the owner SQL exists, because production migrations do not run from here", () => {
  const sql = "prisma/owner-sql/20261203_billing_records.sql";
  assert.ok(exists(sql), "the migration is armed for the owner to run");
  const src = q(sql);
  assert.match(src, /CREATE TABLE IF NOT EXISTS "Payment"/, "idempotent — safe to re-run");
  assert.match(src, /CREATE TABLE IF NOT EXISTS "Invoice"/);
  assert.match(src, /ON DELETE CASCADE/, "a deleted account takes its receipts with it");
});

test("the webhook records a charge, and never fails a payment over the paperwork", () => {
  const webhook = q("src/app/api/payments/webhook/[provider]/route.ts");
  assert.match(webhook, /recordCharge\(/, "the confirmed charge is recorded");
  // Premium access matters more than the invoice: a provider callback that
  // throws on invoice generation would leave a paying customer locked out.
  assert.match(webhook, /\.catch\(\(e\) => \{[\s\S]{0,700}return null;/, "and a failure there degrades, not throws");
  assert.match(webhook, /granted below and matters more than the paper trail/, "with the reason on record");
});

test("the charge is keyed on the CHARGE, not on the callback", () => {
  // The trap: keying the charge on PaymentEvent.eventId (the callback) would
  // either collapse two charges into one row, or — using the subscription id
  // alone — make the unique index block the second month from ever recording.
  const webhook = q("src/app/api/payments/webhook/[provider]/route.ts");
  assert.match(webhook, /PaymentEvent\.eventId keys the/, "the distinction is documented");
  assert.match(webhook, /chargeRef = asId\(session\.payment_intent\) \|\| session\.id/, "Stripe uses the payment intent");
  assert.match(webhook, /chargeRef = asId\(event\.payload\?\.payment\?\.entity\?\.id\)/, "Razorpay uses its payment id");
  assert.match(webhook, /chargeRef = classified\.providerRef/, "Paystack uses the transaction reference");
  // And when a provider offers no per-charge id, the compound key is per-charge
  // AND replay-safe, because a replay is stopped by the PaymentEvent gate.
  assert.match(webhook, /\$\{providerRef\}:\$\{eventId\}/, "with a documented fallback");
});

test("recording is idempotent on the provider's transaction reference", () => {
  const lib = q("src/lib/invoices.ts");
  assert.match(lib, /findUnique\(\{\s*where: \{ providerRef: input\.providerRef \}/s, "an existing charge is returned, not duplicated");
  assert.match(lib, /if \(!input\.providerRef\) return null/, "an unkeyed charge is refused outright");
});

test("an unknown country gets no invented tax line", () => {
  const lib = q("src/lib/invoices.ts");
  assert.match(lib, /US: \{ rateBps: 0, label: "Sales tax \(US\)" \}/, "the US has no single rate, so none is recorded");
  assert.match(lib, /return \{ rateBps: 0, label: null \}/, "an unlisted market records zero");
  assert.match(lib, /NEVER invented|never invented|An invented tax line/, "and the reason is stated");
});

test("the billing page shows the money, not a shell", () => {
  const page = q("src/app/billing/page.tsx");
  assert.match(page, /prisma\.payment\.findMany/, "it reads real charges");
  assert.match(page, /prisma\.invoice\.findMany/, "and real invoices");
  assert.match(page, /force-dynamic/, "per-user, never prerendered");
  assert.match(page, /if \(!user\) redirect\("\/login\?next=\/billing"\)/, "signed-in only, and back whence you came");
  // The labels the brief asked for.
  assert.match(page, /p\.status === "paid"[\s\S]{0,40}\?\s*"Paid"/, "a paid label");
  assert.match(page, /"Unpaid"/, "and an unpaid one");
  // The cost breakdown, from the stored lines rather than recomputed.
  assert.match(page, /Subtota|Subtotal|inv\.subtotalCents/, "a subtotal line");
  assert.match(page, /inv\.vatCents/, "a tax line");
  assert.match(page, /Total<\/dt>/, "and a total");
});

test("the billing page does not promise a PDF it cannot produce", () => {
  const page = q("src/app/billing/page.tsx");
  assert.match(page, /inv\.pdfUrl \?/, "a real link only when a PDF exists");
  assert.match(page, /PDF generation is not live yet/, "and an honest sentence when it does not");
});

test("cancellation is honest about what it actually is", () => {
  const page = q("src/app/billing/page.tsx");
  assert.match(page, /mailto:support@gnostiri\.app/, "the path is a real contact, not a dead button");
  assert.match(page, /provider\s+integration/, "and the page says a portal is a provider integration");
});

test("the billing page is reachable — a hidden page is worth nothing", () => {
  const nav = q("src/components/chrome/nav-model.ts");
  assert.match(nav, /\/billing/, "the account nav has the door");
  assert.match(nav, /Billing & receipts/, "labelled for a human");
  const profile = q("src/app/profile/page.tsx");
  assert.match(profile, /href=\{premium \? "\/billing" : "\/pricing"\}/, "and the profile's membership card leads to it");
  // "Manage membership" used to link back to the PAYWALL.
  assert.doesNotMatch(profile, /Manage membership[\s\S]{0,80}href="\/pricing"[\s\S]{0,40}Manage/, "not back to /pricing");
});
test("the page degrades honestly until the owner runs the migration", () => {
  // The tables are created by owner SQL. Shipping the page without this guard
  // would put a 500 route on a live site for as long as the SQL is unrun.
  const page = q("src/app/billing/page.tsx");
  assert.match(page, /readBilling\(user\.id\)/, "the reads are guarded");
  assert.match(page, /code === "P2021"/, "a missing table is recognised, not guessed at");
  assert.match(page, /ready: false as const/, "and reported distinctly from an empty history");
  assert.match(page, /Payment records are being set up/, "with a sentence that says what is and is not live");
  assert.match(page, /Nothing you have paid is lost/, "and that no money is at risk");
  // A real fault must still surface rather than being swallowed by the guard.
  assert.match(page, /throw error;/, "anything other than a missing table rethrows");
});
