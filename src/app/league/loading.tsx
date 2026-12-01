import SectionLoading from "@/components/ui/SectionLoading";

/**
 * League segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 */
export default function LeagueLoading() {
  return <SectionLoading segment="League" variant="list" />;
}
