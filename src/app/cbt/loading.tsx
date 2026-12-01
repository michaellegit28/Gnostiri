import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Timed CBT segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 */
export default function CbtLoading() {
  return <SectionLoading segment="Timed CBT" variant="dashboard" />;
}
