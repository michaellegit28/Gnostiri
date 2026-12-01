import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Launch segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 */
export default function LaunchLoading() {
  return <SectionLoading segment="Launch" variant="form" />;
}
