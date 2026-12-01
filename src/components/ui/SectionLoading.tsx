import Skeleton from "./Skeleton";

/**
 * SectionLoading — the shared loading shell for a segment root.
 *
 * Convention (matches highschool/ and discovery/): server component, no
 * fetching, `role="status"` + `aria-busy` + a segment `aria-label`, and an
 * sr-only "Loading…" so screen readers get the state, not just a pulse.
 *
 * The 20 dynamic segments that had no boundary at all stalled with no
 * feedback on a slow render; each now declares its shape here instead of
 * duplicating skeleton markup.
 */
export type SectionLoadingVariant = "cards" | "list" | "dashboard" | "form";

const SHAPES: Record<SectionLoadingVariant, () => JSX.Element> = {
  cards: () => (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  ),
  list: () => (
    <div className="space-y-4">
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-20 w-full" />
    </div>
  ),
  dashboard: () => (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  ),
  form: () => (
    <div className="space-y-6">
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="ml-auto h-12 w-40" />
    </div>
  ),
};

export default function SectionLoading({
  segment,
  variant = "cards",
}: {
  /** Segment name for the accessible label, e.g. "Progress". */
  segment: string;
  variant?: SectionLoadingVariant;
}) {
  const Shape = SHAPES[variant];
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={`Loading ${segment} content`}
      className="min-h-screen bg-transparent text-slate-100"
    >
      <div className="mx-auto w-full max-w-6xl space-y-8 px-5 py-10 md:px-10 md:py-12">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-12 w-2/3" />
        <Shape />
        <p className="sr-only">Loading…</p>
      </div>
    </div>
  );
}