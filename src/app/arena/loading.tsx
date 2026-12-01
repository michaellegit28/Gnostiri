import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Arena segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 */
export default function ArenaLoading() {
  return <SectionLoading segment="Arena" variant="cards" />;
}
