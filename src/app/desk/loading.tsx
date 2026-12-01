import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Desk segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 */
export default function DeskLoading() {
  return <SectionLoading segment="Desk" variant="list" />;
}
