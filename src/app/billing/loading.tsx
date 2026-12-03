import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Billing segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 *
 * This page is force-dynamic (it reads the signed-in user's payments), and a
 * force-dynamic route without a boundary shows a stalled blank screen for the
 * whole render — which on a DB-backed page is seconds, not milliseconds. The
 * contract test in tests/loading-boundaries.test.mjs pins this; it caught the
 * omission, along with two others, on the first run.
 */
export default function BillingLoading() {
  return <SectionLoading segment="Billing" variant="cards" />;
}