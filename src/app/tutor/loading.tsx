import SectionLoading from "@/components/ui/SectionLoading";

/**
 * Tutor segment loading — stack order applies after 01 (Skeleton) via the
 * shared SectionLoading shell. Server component, no fetching.
 */
export default function TutorLoading() {
  return <SectionLoading segment="Tutor" variant="dashboard" />;
}
