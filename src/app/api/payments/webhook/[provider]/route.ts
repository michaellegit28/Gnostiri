import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createHash, createHmac, timingSafeEqual } from "crypto";
import prisma from "@/lib/db";
import {
  classifyPaystackEvent,
  paystackEventId,
  verifyPaystackEvent,
} from "@/lib/payments";
import { recordCharge, INVOICE_DESCRIPTION } from "@/lib/invoices";

function validHmac(secret: string, body: string, signature: string) {
  const digest = createHmac("sha256", secret).update(body).digest("hex");
  const left = Buffer.from(digest); const right = Buffer.from(signature || "");
  return left.length === right.length && timingSafeEqual(left, right);
}

/** A provider id, when the payload actually carries a string one. */
function asId(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export async function POST(req: NextRequest, { params }: { params: { provider: string } }) {
  const provider = params.provider;
  const raw = await req.text();
  let providerRef = ""; let paid = false; let appSubscriptionId = "";
  let cancelled = false;
  let eventId = "";
  // Audit fields for the charged amount (schema currency/amountCents) — set
  // from the provider payload where the event carries them. Never logged.
  let chargeCurrency: string | undefined;
  let chargeAmount: number | undefined;
  // Per-charge reference for the billing record. PaymentEvent.eventId keys the
  // CALLBACK; this keys the CHARGE. They are different things: a provider can
  // send one callback per charge under many event types, so keying the charge
  // on the callback id would either collapse two charges into one row or, if we
  // used the subscription id alone, block the second month from ever being
  // recorded. Where a provider offers no per-charge id, the compound
  // `${subscriptionId}:${eventId}` is per-charge AND replay-safe, because a
  // replay carries a byte-identical body and is stopped by the PaymentEvent
  // gate before it ever reaches here.
  let chargeRef: string | undefined;
  let chargeCountry: string | undefined;
  try {
    if (provider === "stripe") {
      const secret = process.env.STRIPE_WEBHOOK_SECRET; const signature = req.headers.get("stripe-signature") || "";
      if (!secret || !process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      const event = stripe.webhooks.constructEvent(raw, signature, secret);
      eventId = event.id;
      if (event.type === "checkout.session.completed") { const session = event.data.object as Stripe.Checkout.Session; providerRef = typeof session.subscription === "string" ? session.subscription : session.id; appSubscriptionId = session.metadata?.subscriptionId || ""; paid = session.payment_status === "paid"; chargeRef = asId(session.payment_intent) || session.id; }
      if (event.type === "invoice.paid") { const invoice = event.data.object as any; const subId = typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription?.id; if (subId) { const stripeSub = await stripe.subscriptions.retrieve(subId); providerRef = subId; appSubscriptionId = stripeSub.metadata.subscriptionId || ""; paid = true; chargeRef = asId(invoice.payment_intent) || asId(invoice.id); } }
      if (event.type === "customer.subscription.deleted") { const stripeSub = event.data.object as Stripe.Subscription; providerRef = stripeSub.id; appSubscriptionId = stripeSub.metadata.subscriptionId || ""; cancelled = true; }
    } else if (provider === "paystack") {
      // Signature-gated BEFORE any state change. Paystack signs with HMAC-SHA512
      // (docs 2026-11-25): legacy x-paystack-signature over the raw body with
      // the secret key, or the newer Paystack-Signature t/v1 scheme with the
      // dashboard signing secret. Both are honoured in src/lib/payments.ts.
      const scheme = verifyPaystackEvent(
        raw,
        {
          paystackSignature: req.headers.get("paystack-signature"),
          xPaystackSignature: req.headers.get("x-paystack-signature"),
        },
        {
          secretKey: process.env.PAYSTACK_SECRET_KEY,
          webhookSecret: process.env.PAYSTACK_WEBHOOK_SECRET,
        }
      );
      if (!scheme) return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
      const event = JSON.parse(raw);
      const classified = classifyPaystackEvent(event);
      providerRef = classified.providerRef;
      appSubscriptionId = classified.appSubscriptionId;
      paid = classified.paid;
      cancelled = classified.cancelled;
      chargeCurrency = classified.currency;
      chargeAmount = classified.amount;
      // Paystack's transaction reference IS the per-charge id (it is what
      // Subscription.providerRef stores), so no compound key is needed.
      chargeRef = classified.providerRef;
      eventId = paystackEventId(raw); // content hash — replays dedupe
    } else if (provider === "razorpay") {
      const signature = req.headers.get("x-razorpay-signature") || ""; const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
      if (!secret || !validHmac(secret, raw, signature)) return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
      const event = JSON.parse(raw); if (["subscription.activated", "subscription.charged"].includes(event.event)) { providerRef = event.payload?.subscription?.entity?.id; paid = Boolean(providerRef); chargeRef = asId(event.payload?.payment?.entity?.id); } if (event.event === "subscription.cancelled" || event.event === "subscription.halted") { providerRef = event.payload?.subscription?.entity?.id; cancelled = Boolean(providerRef); }
      eventId = `razorpay:${createHash("sha256").update(raw).digest("hex")}`;
    } else return NextResponse.json({ error: "Provider not found" }, { status: 404 });
    if ((paid || cancelled) && (providerRef || appSubscriptionId)) {
      if (!eventId) return NextResponse.json({ error: "Missing event identifier" }, { status: 400 });
      const priorEvent = await prisma.paymentEvent.findUnique({ where: { eventId } });
      if (priorEvent) return NextResponse.json({ received: true, duplicate: true });
      const subscription = await prisma.subscription.findFirst({ where: { OR: [...(providerRef ? [{ providerRef }] : []), ...(appSubscriptionId ? [{ id: appSubscriptionId }] : [])] }, include: { user: { select: { country: true, email: true, name: true } } } });
      if (!subscription) return NextResponse.json({ error: "Subscription not found" }, { status: 503 });
      await prisma.$transaction(async (tx) => {
        await tx.paymentEvent.create({ data: { eventId, provider } });
        // The billing record. Without this a subscriber has no history to look
        // at: Subscription is one mutable row that each charge overwrites.
        // recordCharge is idempotent on the provider's transaction id, so a
        // replayed callback cannot mint a second charge for the same money.
        const recorded = await recordCharge({
          userId: subscription.userId,
          email: subscription.user?.email ?? "",
          name: subscription.user?.name ?? null,
          subscriptionId: subscription.id,
          provider,
          // Stripe gives a subscription id here; the charge it bills is the
          // provider-side reference. Prefer the explicit charge reference when
          // the provider sent one, else the subscription reference.
          providerRef: chargeRef || `${providerRef}:${eventId}`,
          amountCents: typeof chargeAmount === "number" ? chargeAmount : (subscription.amountCents ?? 0),
          currency: (chargeCurrency || subscription.currency || "USD").toUpperCase(),
          billingPeriod: subscription.billingPeriod,
          description: INVOICE_DESCRIPTION(subscription.billingPeriod === "annual" ? "annual" : "monthly"),
          country: chargeCountry ?? subscription.user?.country ?? null,
        }).catch((e) => {
          // Never fail a payment callback over the invoice: premium access is
          // already granted below and matters more than the paper trail. Log it
          // so the gap is visible rather than silent.
          console.error("charge recording failed", e);
          return null;
        });
        if (subscription && cancelled) await tx.subscription.update({ where: { id: subscription.id }, data: { providerRef: providerRef || subscription.providerRef, tier: "free", plan: "free", status: "canceled", domainAccess: [], expiresAt: new Date() } });
        else if (subscription && paid) {
          const duration = subscription.billingPeriod === "annual" ? 365 : 30;
          // ROADMAP §6: the product sold at /pricing is "Gnostiri Prime"
          // (all-access). plan "prime" is what every gate actually reads
          // (hasPremiumAccess → university/highschool/extras all pass for
          // prime; getEntitlements → all paid features). tier stays "premium"
          // for the legacy checks (/api/entitlements/prime, cups, season
          // rewards). The old payload set only tier — which left plan at its
          // "free" default and LOCKED PAID USERS OUT of every gate.
          await tx.subscription.update({
            where: { id: subscription.id },
            data: {
              providerRef: providerRef || subscription.providerRef,
              tier: "premium",
              plan: "prime",
              status: "active",
              domainAccess: ["highschool", "university", "extras"],
              expiresAt: new Date(Date.now() + duration * 86400000),
              ...(chargeCurrency ? { currency: chargeCurrency } : {}),
              ...(typeof chargeAmount === "number" ? { amountCents: chargeAmount } : {}),
            },
          });
        }
      });
    }
    return NextResponse.json({ received: true });
  } catch (error) { console.error("Payment webhook failed", error); return NextResponse.json({ error: "Webhook processing failed" }, { status: 400 }); }
}
