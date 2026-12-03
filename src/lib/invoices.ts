import prisma from "@/lib/db";

/**
 * Billing records — the charge and the invoice built from it.
 *
 * Before this existed, a subscriber's only view of what they had paid was the
 * single mutable Subscription row, which every new charge overwrote. There was
 * no history, and therefore nothing a /billing page could honestly render.
 * `PaymentEvent` is a separate thing and stays separate: it is a webhook
 * idempotency ledger (eventId + provider), not a payment record.
 */

/** Basis points, so 7.5% is 750. Stored per-invoice, never assumed later. */
const VAT_RATES_BPS: Record<string, { rateBps: number; label: string }> = {
  // NOT TAX ADVICE. These are the headline rates for the markets the price
  // table in src/lib/plans.ts sells into, recorded so an invoice has a tax line
  // rather than a silent zero. Whether the price is inclusive or exclusive of
  // tax, digital-services scope, and reverse charge for B2B all need a real
  // accountant before this is used to bill anyone. See the owner note in
  // STATE.md — do not treat this table as reviewed.
  NG: { rateBps: 750, label: "VAT (Nigeria)" },
  GH: { rateBps: 1500, label: "VAT + levies (Ghana)" },
  KE: { rateBps: 1600, label: "VAT (Kenya)" },
  IN: { rateBps: 1800, label: "GST (India)" },
  GB: { rateBps: 2000, label: "VAT (United Kingdom)" },
  EU: { rateBps: 2000, label: "VAT (EU)" },
  US: { rateBps: 0, label: "Sales tax (US)" }, // state-level; no single rate
  PK: { rateBps: 0, label: "Sales tax (Pakistan)" },
};

export function vatForCountry(country: string | null | undefined): {
  rateBps: number;
  label: string | null;
} {
  const code = (country || "").trim().toUpperCase();
  const found = VAT_RATES_BPS[code];
  // Unknown market: record zero and a null label. An invented tax line is worse
  // than an absent one — the invoice would assert a liability we cannot justify.
  if (!found) return { rateBps: 0, label: null };
  return { rateBps: found.rateBps, label: found.label };
}

/** Subtotal, tax and total for an amount, with the tax additive. */
export function costBreakdown(
  subtotalCents: number,
  rateBps: number,
): { subtotalCents: number; vatCents: number; totalCents: number } {
  const vatCents = Math.round((subtotalCents * rateBps) / 10000);
  return { subtotalCents, vatCents, totalCents: subtotalCents + vatCents };
}

/**
 * A human-readable invoice reference. Uniqueness is enforced by the schema and
 * retried by the caller — deriving it from a counter would need a sequence
 * table, and a random suffix on a dated prefix is collision-safe enough with
 * the retry.
 */
export function invoiceNumber(now = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `GN-${y}${m}-${suffix}`;
}

export const INVOICE_DESCRIPTION = (period: "monthly" | "annual") =>
  period === "annual" ? "Gnostiri Prime — annual" : "Gnostiri Prime — monthly";

/**
 * Record a confirmed charge and the invoice it produced, in one transaction.
 *
 * Idempotent on `providerRef`: a replayed provider callback returns the invoice
 * it already made rather than double-charging the ledger. The caller has
 * already deduped on the *event* id in PaymentEvent; this is the second gate,
 * keyed on the *charge*, because one provider event type can map to a charge
 * we have already recorded under a different event id.
 */
export async function recordCharge(input: {
  userId: string;
  email: string;
  name?: string | null;
  subscriptionId: string | null;
  provider: string;
  providerRef: string;
  amountCents: number;
  currency: string;
  billingPeriod: string;
  description: string;
  country: string | null;
}): Promise<{ paymentId: string; invoiceId: string; invoiceNumber: string } | null> {
  // providerRef must be present: without it we cannot dedupe, and a charge we
  // cannot dedupe is a charge we can double-record.
  if (!input.providerRef) return null;

  const existing = await prisma.payment.findUnique({
    where: { providerRef: input.providerRef },
    select: { id: true, invoice: { select: { id: true, number: true } } },
  });
  if (existing) {
    return {
      paymentId: existing.id,
      invoiceId: existing.invoice?.id ?? "",
      invoiceNumber: existing.invoice?.number ?? "",
    };
  }

  const { rateBps, label } = vatForCountry(input.country);
  const { subtotalCents, vatCents, totalCents } = costBreakdown(input.amountCents, rateBps);
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        userId: input.userId,
        subscriptionId: input.subscriptionId,
        provider: input.provider,
        providerRef: input.providerRef,
        amountCents: input.amountCents,
        currency: input.currency,
        status: "paid",
        billingPeriod: input.billingPeriod,
        description: input.description,
        paidAt: now,
      },
    });

    const invoice = await createInvoiceRow(tx, {
      userId: input.userId,
      email: input.email,
      name: input.name ?? null,
      paymentId: payment.id,
      currency: input.currency,
      subtotalCents,
      vatCents,
      totalCents,
      rateBps,
      vatLabel: label,
      description: input.description,
      billingPeriod: input.billingPeriod,
      country: input.country,
    });

    return {
      paymentId: payment.id,
      invoiceId: invoice.id,
      invoiceNumber: invoice.number,
    };
  });
}

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

async function createInvoiceRow(
  tx: Tx,
  input: {
    userId: string;
    email: string;
    name: string | null;
    paymentId: string;
    currency: string;
    subtotalCents: number;
    vatCents: number;
    totalCents: number;
    rateBps: number;
    vatLabel: string | null;
    description: string;
    billingPeriod: string;
    country: string | null;
  },
) {
  // The number is unique-constrained; retry a collision rather than failing a
  // payment callback over a cosmetic reference.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await tx.invoice.create({
        data: {
          number: invoiceNumber(),
          userId: input.userId,
          paymentId: input.paymentId,
          status: "paid",
          currency: input.currency,
          subtotalCents: input.subtotalCents,
          vatCents: input.vatCents,
          totalCents: input.totalCents,
          vatRateBps: input.rateBps,
          vatLabel: input.vatLabel,
          lineItems: [
            {
              description: input.description,
              quantity: 1,
              unitCents: input.subtotalCents,
              totalCents: input.subtotalCents,
            },
          ],
          issuedAt: new Date(),
          billedToEmail: input.email,
          billedToName: input.name,
          billedToCountry: input.country,
        },
      });
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code !== "P2002" || attempt === 2) throw e;
    }
  }
  throw new Error("Could not allocate an invoice number");
}

/** Format a minor-unit amount for display. Currency-agnostic, locale-agnostic. */
export function formatMinor(amountCents: number, currency: string): string {
  const symbols: Record<string, string> = {
    NGN: "₦",
    GHS: "₵",
    KES: "KSh",
    INR: "₹",
    PKR: "Rs",
    GBP: "£",
    EUR: "€",
    USD: "$",
  };
  const symbol = symbols[currency.toUpperCase()] ?? `${currency.toUpperCase()} `;
  return `${symbol}${(amountCents / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}