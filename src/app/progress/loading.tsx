import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Progress segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 */
export default function ProgressLoading() {
  return <SectionLoading segment="Progress" variant="dashboard" />;
}
