import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Library segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 */
export default function LibraryLoading() {
  return <SectionLoading segment="Library" variant="cards" />;
}
