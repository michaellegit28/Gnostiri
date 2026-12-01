import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Practice segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 */
export default function PracticeLoading() {
  return <SectionLoading segment="Practice" variant="cards" />;
}
