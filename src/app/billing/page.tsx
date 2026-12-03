import Link from "next/link";
import { redirect } from "next/navigation";
import { CreditCard, Download, FileText, Receipt } from "lucide-react";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { hasPremiumAccess } from "@/lib/entitlements";
import { formatMinor, INVOICE_DESCRIPTION } from "@/lib/invoices";
import { primePriceForCountry } from "@/lib/plans";

export const dynamic = "force-dynamic";

/**
 * The billing tables are created by prisma/owner-sql/20261203_billing_records.sql,
 * which the owner runs in the Supabase SQL editor. Until then the columns this
 * page reads do not exist, and an unguarded query would turn the whole page into
 * a 500 — a broken route on a live site, which is worse than a page that says
 * what is happening. So the read is guarded and degrades to "not set up yet".
 */
async function readBilling(userId: string) {
  try {
    const [payments, invoices] = await Promise.all([
      prisma.payment.findMany({
        where: { userId },
        orderBy: { paidAt: "desc" },
        take: 50,
        include: { invoice: true },
      }),
      prisma.invoice.findMany({
        where: { userId },
        orderBy: { issuedAt: "desc" },
        take: 50,
        include: { payment: true },
      }),
    ]);
    return { ready: true as const, payments, invoices };
  } catch (error) {
    // P2021 = the table does not exist. Anything else is a real fault and should
    // still surface — but not as a blank 500.
    const code = (error as { code?: string })?.code;
    if (code === "P2021") return { ready: false as const, payments: [], invoices: [] };
    throw error;
  }
}

/**
 * Billing — what you pay, what you paid, and the paper to prove it.
 *
 * This page could not exist honestly before the Payment/Invoice tables: the
 * only record was one mutable Subscription row that every charge overwrote, so
 * there was no history to show. Everything below reads those tables.
 *
 * What it deliberately does NOT claim: a downloadable PDF (no invoice
 * generation exists yet — the row says so rather than offering a 404), and a
 * self-serve cancel portal (cancellation is a provider action; the honest path
 * is email, and it says that).
 */
export default async function BillingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/billing");

  const [premium, subscription, billing] = await Promise.all([
    hasPremiumAccess({ id: user.id, email: user.email }, "highschool"),
    prisma.subscription.findFirst({
      where: { userId: user.id, status: { not: "canceled" } },
      orderBy: { updatedAt: "desc" },
    }),
    readBilling(user.id),
  ]);
  const payments = billing.payments;
  const invoices = billing.invoices;

  const country = user.country ?? "US";
  // The currency the student would pay in, taken from the same price table the
  // /pricing page reads — used only when no charge has ever been recorded.
  const localPrice = primePriceForCountry(
    country,
    subscription?.billingPeriod === "annual" ? "annual" : "monthly",
  );
  const lifetimeCents = payments.reduce((sum, p) => sum + p.amountCents, 0);
  const lifetimeCurrency = payments[0]?.currency ?? localPrice.currency;

  return (
    <main className="mx-auto max-w-3xl px-5 py-8 md:py-12">
      <Link
        href="/profile"
        className="gn-motion inline-flex min-h-[44px] items-center text-sm text-muted transition-colors hover:text-electric-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        ← Profile
      </Link>

      <header className="mt-4">
        <p className="text-[11px] uppercase tracking-[0.3em] text-electric-text">Billing</p>
        <h1 className="mt-3 font-serif text-3xl font-bold text-slate-100 md:text-4xl">
          Your plan and your receipts
        </h1>
      </header>

      {/* ── Current plan ─────────────────────────────────────────────────── */}
      <section className="gn-shadow mt-8 rounded-2xl border border-gold/30 bg-gold/[0.06] p-6">
        <div className="flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-gold" aria-hidden />
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-electric-text">
            Current plan
          </h2>
        </div>
        <p className="mt-3 font-serif text-2xl font-bold text-slate-100">
          {premium ? "Gnostiri Prime" : "Free plan"}
        </p>

        {premium && subscription ? (
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Price</dt>
              <dd className="font-semibold text-slate-100">
                {formatMinor(subscription.amountCents ?? 0, subscription.currency ?? localPrice.currency)} /{" "}
                {subscription.billingPeriod === "annual" ? "year" : "month"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">
                {subscription.billingPeriod === "annual" ? "Renews" : "Renews"}
              </dt>
              <dd className="font-semibold text-slate-100">
                {subscription.expiresAt
                  ? subscription.expiresAt.toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })
                  : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Paid with</dt>
              <dd className="font-semibold text-slate-100 capitalize">
                {subscription.provider ?? "—"}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="mt-2 text-sm text-muted">
            You are on the free plan. Prime opens the full library, the whole Desk
            pipeline and unlimited tutor access.
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/pricing"
            className="gn-motion inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-6 font-semibold text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.98]"
          >
            {premium ? "Change plan" : "See Gnostiri Prime"}
          </Link>
          {premium && (
            <a
              href="mailto:support@gnostiri.app?subject=Cancel%20my%20Gnostiri%20Prime%20subscription"
              className="gn-motion inline-flex min-h-[44px] items-center justify-center rounded-xl border border-line px-6 font-semibold text-slate-300 transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel subscription
            </a>
          )}
        </div>

        {/* Honest, not aspirational: a self-serve cancel portal is a provider
            integration (Stripe Customer Portal), not a button. */}
        {premium && (
          <p className="mt-3 text-xs text-muted">
            Cancelling is handled by our payments team so nothing lapses mid-term —
            you keep access until the date shown above, and no further charge is
            taken.
          </p>
        )}
      </section>

      {/* ── Payment history ──────────────────────────────────────────────── */}
      <section className="mt-10">
        <h2 className="font-serif text-xl font-semibold text-ink">Payment history</h2>
        {!billing.ready && (
          <p className="mt-3 rounded-xl border border-line bg-surface/40 p-4 text-sm text-muted">
            Payment records are being set up. Your plan above is live and correct —
            the history and invoices will appear here as soon as the billing
            tables are created. Nothing you have paid is lost.
          </p>
        )}
        {payments.length === 0 ? (
          <p className="mt-3 rounded-xl border border-line bg-surface/40 p-4 text-sm text-muted">
            No payments yet. Once you subscribe, every charge appears here with the
            date, the amount and the invoice it produced.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 bg-surface/40 px-4 py-3">
                <Receipt className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {p.description ?? INVOICE_DESCRIPTION(p.billingPeriod === "annual" ? "annual" : "monthly")}
                  </p>
                  <p className="text-xs text-muted">
                    {p.paidAt
                      ? p.paidAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
                      : "—"}
                    {" · "}
                    <span className="capitalize">{p.provider}</span>
                  </p>
                </div>
                <span className="text-sm font-semibold tabular-nums text-slate-100">
                  {formatMinor(p.amountCents, p.currency)}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    p.status === "paid"
                      ? "bg-teal-500/15 text-teal-300"
                      : p.status === "refunded"
                        ? "bg-amber-500/15 text-amber-300"
                        : p.status === "failed"
                          ? "bg-rose-500/15 text-rose-300"
                          : "bg-slate-500/15 text-slate-300"
                  }`}
                >
                  {p.status === "paid"
                    ? "Paid"
                    : p.status === "refunded"
                      ? "Refunded"
                      : p.status === "failed"
                        ? "Failed"
                        : "Pending"}
                </span>
              </li>
            ))}
          </ul>
        )}
        {payments.length > 0 && (
          <p className="mt-2 text-xs text-muted">
            Lifetime total:{" "}
            <span className="font-semibold text-slate-200">
              {formatMinor(lifetimeCents, lifetimeCurrency)}
            </span>
          </p>
        )}
      </section>

      {/* ── Invoices ─────────────────────────────────────────────────────── */}
      <section className="mt-10">
        <h2 className="font-serif text-xl font-semibold text-ink">Invoices</h2>
        {invoices.length === 0 ? (
          <p className="mt-3 rounded-xl border border-line bg-surface/40 p-4 text-sm text-muted">
            No invoices yet. An invoice is issued with every successful charge.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {invoices.map((inv) => {
              const items = Array.isArray(inv.lineItems)
                ? (inv.lineItems as Array<{ description?: string; quantity?: number; unitCents?: number }>)
                : [];
              return (
                <li key={inv.id} className="rounded-2xl border border-line bg-surface/40 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted" aria-hidden />
                        <p className="font-mono text-sm font-semibold text-ink">{inv.number}</p>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        Issued{" "}
                        {inv.issuedAt.toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        inv.status === "paid"
                          ? "bg-teal-500/15 text-teal-300"
                          : inv.status === "void"
                            ? "bg-slate-500/15 text-slate-300"
                            : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {inv.status === "paid" ? "Paid" : inv.status === "void" ? "Void" : "Unpaid"}
                    </span>
                  </div>

                  {/* The cost breakdown — auditable, not recomputed from a total. */}
                  <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
                    {items.length > 0 ? (
                      items.map((item, i) => (
                        <div key={i} className="flex justify-between gap-4">
                          <dt className="min-w-0 flex-1 truncate text-muted">
                            {item.description ?? "Gnostiri Prime"}
                            {typeof item.quantity === "number" && item.quantity > 1 ? ` × ${item.quantity}` : ""}
                          </dt>
                          <dd className="tabular-nums text-slate-200">
                            {formatMinor(
                              typeof item.unitCents === "number" ? item.unitCents : inv.subtotalCents,
                              inv.currency,
                            )}
                          </dd>
                        </div>
                      ))
                    ) : (
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted">Gnostiri Prime</dt>
                        <dd className="tabular-nums text-slate-200">
                          {formatMinor(inv.subtotalCents, inv.currency)}
                        </dd>
                      </div>
                    )}
                    {inv.vatCents > 0 && (
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted">
                          {inv.vatLabel ?? "Tax"}{" "}
                          <span className="tabular-nums">
                            ({(inv.vatRateBps / 100).toFixed(2).replace(/\.00$/, "")}%)
                          </span>
                        </dt>
                        <dd className="tabular-nums text-slate-200">{formatMinor(inv.vatCents, inv.currency)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-4 border-t border-line pt-1.5">
                      <dt className="font-semibold text-ink">Total</dt>
                      <dd className="font-semibold tabular-nums text-slate-100">
                        {formatMinor(inv.totalCents, inv.currency)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
                    <span>
                      Billed to {inv.billedToName ?? inv.billedToEmail}
                      {inv.billedToCountry ? ` · ${inv.billedToCountry}` : ""}
                    </span>
                    {inv.pdfUrl ? (
                      <a
                        href={inv.pdfUrl}
                        className="gn-motion inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line px-3 font-semibold text-slate-300 transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden />
                        Download PDF
                      </a>
                    ) : (
                      <span className="italic">
                        PDF generation is not live yet — the breakdown above is the
                        invoice of record.
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="mt-10 text-xs text-muted">
        Amounts are recorded from the payment that actually cleared, in the currency
        you paid in. Tax lines show the statutory rate for the country on your
        account and are informational — ask your tax adviser how they apply to you.
      </p>
    </main>
  );
}