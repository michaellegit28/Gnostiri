import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Study segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 */
export default function StudyLoading() {
  return <SectionLoading segment="Study" variant="cards" />;
}
