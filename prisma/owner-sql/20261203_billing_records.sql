-- Billing records — the charge and the invoice built from it.
--
-- The gap this closes: "PaymentEvent" is a webhook idempotency ledger
-- (eventId + provider) and carries no amount, no currency and no user link.
-- "Subscription" is ONE mutable row that every new charge overwrites. So a
-- subscriber had no payment history at all — there was nothing a /billing page
-- could honestly render, and no way to see, manage or cancel a plan.
--
-- Run in the Supabase SQL editor (rule 7: production migrations in file order).
-- Idempotent: every statement is IF NOT EXISTS, safe to re-run.
--
-- RLS follows the other ~74 public tables: enabled, zero policies. Prisma
-- connects as the postgres role which bypasses RLS, and the app never reads
-- these tables through the REST API (its browser Supabase client is auth-only).

CREATE TABLE IF NOT EXISTS "Payment" (
  "id"             TEXT PRIMARY KEY,
  "userId"         TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "subscriptionId" TEXT REFERENCES "Subscription"("id") ON DELETE SET NULL,
  -- Which provider took the money.
  "provider"       TEXT NOT NULL,
  -- The provider's own transaction/session id. UNIQUE: this is the idempotency
  -- key for the CHARGE, distinct from PaymentEvent.eventId (which keys the
  -- callback). See the comment in the webhook route for why they differ.
  "providerRef"    TEXT NOT NULL UNIQUE,
  -- Amount actually charged in the smallest currency unit — kobo, pesewas,
  -- cents, paisa — exactly what src/lib/plans.ts prices and the provider took.
  "amountCents"    INTEGER NOT NULL,
  "currency"       TEXT NOT NULL,
  -- pending | paid | failed | refunded
  "status"         TEXT NOT NULL DEFAULT 'paid',
  "billingPeriod"  TEXT NOT NULL DEFAULT 'monthly',
  "description"    TEXT,
  "paidAt"         TIMESTAMP(3),
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Payment_userId_paidAt_idx" ON "Payment"("userId", "paidAt");
CREATE INDEX IF NOT EXISTS "Payment_subscriptionId_idx" ON "Payment"("subscriptionId");

-- The invoice document. The money lives on Payment; this is the presentation
-- and the tax breakdown.
CREATE TABLE IF NOT EXISTS "Invoice" (
  "id"               TEXT PRIMARY KEY,
  "number"           TEXT NOT NULL UNIQUE,      -- e.g. GN-202612-7F3K9Q
  "userId"           TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "paymentId"        TEXT UNIQUE REFERENCES "Payment"("id") ON DELETE SET NULL,

  "status"           TEXT NOT NULL DEFAULT 'paid',  -- paid | open | void

  "currency"         TEXT NOT NULL,
  "subtotalCents"    INTEGER NOT NULL,
  -- 0 when no rate is known for the country — never invented. An invoice that
  -- asserts a tax liability we cannot justify is worse than one with no tax
  -- line. See the owner note in src/lib/invoices.ts.
  "vatCents"         INTEGER NOT NULL DEFAULT 0,
  "totalCents"       INTEGER NOT NULL,
  -- Basis points, e.g. 750 = 7.5%. 0 means "not recorded".
  "vatRateBps"       INTEGER NOT NULL DEFAULT 0,
  "vatLabel"         TEXT,
  -- The line items the invoice was built from, so the breakdown is auditable
  -- rather than recomputed from a total with no derivation.
  "lineItems"        JSONB,

  "issuedAt"         TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "dueAt"            TIMESTAMP(3),

  "billedToName"     TEXT,
  "billedToEmail"    TEXT NOT NULL,
  "billedToCountry"  TEXT,
  -- Null until PDF generation exists — the UI must say so, not offer a 404.
  "pdfUrl"           TEXT,

  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Invoice_userId_issuedAt_idx" ON "Invoice"("userId", "issuedAt");

-- Verify — both must return a row:
SELECT 'Payment' AS table, count(*) FROM pg_class WHERE relname = 'Payment'
UNION ALL SELECT 'Invoice', count(*) FROM pg_class WHERE relname = 'Invoice';