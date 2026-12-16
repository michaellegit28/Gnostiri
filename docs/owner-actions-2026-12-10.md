# Owner actions — 2026-12-10

Everything on this page needs **you**; everything else is already done and
shipped. Nothing here is a secret: no token, key or password value appears in
this file or in the repository.

---

## 1. Run these four SQL files in the Supabase SQL editor

**Dashboard → your project → SQL Editor → New query.** Run them **one at a
time, in this order**. All four are idempotent — re-running them is safe and
changes nothing.

The exact files are in the repo at `prisma/owner-sql/`; the SQL is inlined
below so you can paste it straight into the editor.

### 1.1 `20261203_avatar_storage.sql` — profile pictures

Creates the `avatars` storage bucket and its read/write rules. Without it,
uploading a profile picture fails.

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do nothing;

drop policy if exists "avatar reads are public" on storage.objects;
create policy "avatar reads are public"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "avatar writes are own-folder" on storage.objects;
create policy "avatar writes are own-folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatar updates are own-folder" on storage.objects;
create policy "avatar updates are own-folder"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
```

### 1.2 `20261203_billing_records.sql` — payment history + invoices

Creates the `Payment` and `Invoice` tables. Without them there is no payment
history to show and no `/billing` page can honestly render anything.

```sql
CREATE TABLE IF NOT EXISTS "Payment" (
  "id"             TEXT PRIMARY KEY,
  "userId"         TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "subscriptionId" TEXT REFERENCES "Subscription"("id") ON DELETE SET NULL,
  "provider"       TEXT NOT NULL,
  "providerRef"    TEXT NOT NULL UNIQUE,
  "amountCents"    INTEGER NOT NULL,
  "currency"       TEXT NOT NULL,
  "status"         TEXT NOT NULL DEFAULT 'paid',
  "billingPeriod"  TEXT NOT NULL DEFAULT 'monthly',
  "description"    TEXT,
  "paidAt"         TIMESTAMP(3),
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Payment_userId_paidAt_idx" ON "Payment"("userId", "paidAt");
CREATE INDEX IF NOT EXISTS "Payment_subscriptionId_idx" ON "Payment"("subscriptionId");

CREATE TABLE IF NOT EXISTS "Invoice" (
  "id"               TEXT PRIMARY KEY,
  "number"           TEXT NOT NULL UNIQUE,
  "userId"           TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "paymentId"        TEXT UNIQUE REFERENCES "Payment"("id") ON DELETE SET NULL,
  "status"           TEXT NOT NULL DEFAULT 'paid',
  "currency"         TEXT NOT NULL,
  "subtotalCents"    INTEGER NOT NULL,
  "vatCents"         INTEGER NOT NULL DEFAULT 0,
  "totalCents"       INTEGER NOT NULL,
  "vatRateBps"       INTEGER NOT NULL DEFAULT 0,
  "vatLabel"         TEXT,
  "lineItems"        JSONB,
  "issuedAt"         TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "dueAt"            TIMESTAMP(3),
  "billedToName"     TEXT,
  "billedToEmail"    TEXT NOT NULL,
  "billedToCountry"  TEXT,
  "pdfUrl"           TEXT,
  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Invoice_userId_issuedAt_idx" ON "Invoice"("userId", "issuedAt");

SELECT 'Payment' AS table, count(*) FROM pg_class WHERE relname = 'Payment'
UNION ALL SELECT 'Invoice', count(*) FROM pg_class WHERE relname = 'Invoice';
```

### 1.3 `20261205_e2e_probe_cleanup.sql` — remove the first throwaway probe

```sql
DELETE FROM "AnalyticsEvent" WHERE "userId" IN (
  SELECT id FROM "User" WHERE email = 'e2e-probe@gnostiri-e2e.test'
);

DELETE FROM "Profile" WHERE "userId" IN (
  SELECT id FROM "User" WHERE email = 'e2e-probe@gnostiri-e2e.test'
);

DELETE FROM "User" WHERE email = 'e2e-probe@gnostiri-e2e.test';
```

### 1.4 `20261207_e2e_probe_cleanup.sql` — remove the three review-queue probes

```sql
DELETE FROM "AnalyticsEvent" WHERE "userId" IN (
  SELECT id FROM "User" WHERE email IN (
    'rqprobe+1796681212143@gnostiri.test',
    'rq2_1796682267491@gnostiri.test',
    'rq3_1796682419935@gnostiri.test'
  )
);

DELETE FROM "UserPreference" WHERE "userId" IN (
  SELECT id FROM "User" WHERE email IN (
    'rqprobe+1796681212143@gnostiri.test',
    'rq2_1796682267491@gnostiri.test',
    'rq3_1796682419935@gnostiri.test'
  )
);

DELETE FROM "Progress" WHERE "userId" IN (
  SELECT id FROM "User" WHERE email IN (
    'rqprobe+1796681212143@gnostiri.test',
    'rq2_1796682267491@gnostiri.test',
    'rq3_1796682419935@gnostiri.test'
  )
);

DELETE FROM "Profile" WHERE "userId" IN (
  SELECT id FROM "User" WHERE email IN (
    'rqprobe+1796681212143@gnostiri.test',
    'rq2_1796682267491@gnostiri.test',
    'rq3_1796682419935@gnostiri.test'
  )
);

DELETE FROM "User" WHERE email IN (
  'rqprobe+1796681212143@gnostiri.test',
  'rq2_1796682267491@gnostiri.test',
  'rq3_1796682419935@gnostiri.test'
);
```

> **Why the order inside each file matters:** `AnalyticsEvent.userId` is
> `ON DELETE SET NULL`, not `CASCADE`, so those rows survive the `User`
> delete and become orphans. They are deleted explicitly, first.

### How to check it worked

Run this after all four:

```sql
SELECT 'users' AS kind, count(*) FROM "User"
UNION ALL SELECT 'payments', count(*) FROM "Payment"
UNION ALL SELECT 'invoices', count(*) FROM "Invoice"
UNION ALL SELECT 'probe rows', count(*) FROM "User"
  WHERE email LIKE '%gnostiri.test' OR email LIKE '%gnostiri-e2e.test';

SELECT id, name, public FROM storage.buckets WHERE id = 'avatars';
```

You want: `Payment` = 1 and `Invoice` = 1 rows in `pg_class` (from the
`SELECT` inside file 1.2), `probe rows` = 0, and one `avatars` bucket.

---

## 2. Environment variables you must set

These are **names only** — never a value, never in the repo. Put the values in
your `.env` locally and in Vercel → Settings → Environment Variables.

| Name | Needed for | Current state |
|---|---|---|
| `CRON_SECRET` | `/api/cron/study-reminders` | **Unset** — the route answers 503 and refuses to run |
| `OPENAI_BASE_URL` | The AI tutor | Points at a gateway that answers **410 Gone** |
| `OPENAI_TUTOR_MODEL` | The AI tutor | Needs a model the new provider actually serves |
| `OPENAI_API_KEY` (or the provider's own key name) | The AI tutor | Present but the provider rejects it |
| Stripe / Paystack live keys | Checkout | **Not live** — checkout cannot take real money yet |
| `PAYSTACK_WEBHOOK_SECRET` | Paystack webhook signature | Optional but recommended |

All 31 variable names the code reads are already declared in `.env.example`.

### The AI tutor, specifically

The production key exists, but the NVIDIA NIM gateway answers **410 Gone** —
the model is gone, not rate-limited. The route is honest about it: it returns
**503** and never a 500, and it says the provider is not configured rather
than pretending. **This is config-only**: point `OPENAI_BASE_URL` at any
OpenAI-compatible endpoint, set `OPENAI_TUTOR_MODEL` to a model that endpoint
serves, and replace the key. No code change is needed.

---

## 3. One number I need from you

**How many free drills per day should a learner get?**

Right now the free allowance is not gated — every learner can drill as much
as they like. I need the number to wire the limit. Tell me a number and I will
implement it (there is already a per-day counter and a "remaining" field on
the tutor responses, so it is a small change).

---

## 4. Rotate these secrets

These were shared in chat at some point and should be rotated. **Do not paste
the new values here** — put them straight into `.env` and Vercel.

- GitHub personal access token (`GITHUB_TOKEN`)
- Supabase keys (service role + anon)
- Stripe secret key
- Any Atria / OpenAI-compatible provider key

---

## 5. What I have already done on this box (nothing for you to do)

- Installed and configured the **browser tooling**: Chromium 158 (Termux's own
  binary) driven by Python Playwright 1.65.3, with `browse-web` on your PATH.
  `browse-web https://gnostiri.vercel.app` prints the page; add
  `--screenshot out.png` for a capture.
- Built a **live audit harness** that checks 10 routes × 4 viewports
  (320/390/768/1440) for overflow, accessible names, tap-target size,
  disabled-CTA contrast, heading structure and gradient fitting.
- Ran that audit against production and fixed what it found: the accent
  ribbon, the 44px tap-target floor, and the app's own Reduce Motion / Lite
  Mode switches (the CSS animations stopped; the JavaScript ones did not).
- **The "this box can't reach the site" problem was IPv6, not TLS.** `curl -4`
  answers in 7 seconds and Chromium reaches the site fine. No Termux upgrade
  is needed, and no new tool is required for browser QA.

---

## 6. Still open on my side (not waiting on you)

- **Mark for review** on the shared `exam/` surface — it exists only in
  `cbt/ExamRunner.tsx` today. The attempt's `answers` JSON already stores
  `marked`, so it is UI-only with no migration. The spec is preserved as two
  *skipped* tests so it cannot be forgotten.
- **The tablet tier** — the layout jumps from phone straight to desktop;
  there is no real `md:` treatment.
- **Skeleton adoption** — 21 routes have a `loading.tsx`; only 2 pages use
  the shared skeleton component.
- The bottom nav labels `/cbt` and `/practice` both "Practice", and `/desk`
  is "Documents" on one screen and "PDF Desk" on another.
